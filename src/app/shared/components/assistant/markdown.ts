/**
 * Markdown sencillo para las respuestas del asistente.
 * Primero se escapa todo el HTML y solo despues se generan etiquetas propias.
 */

const ENTIDADES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escapar = (texto: string): string => texto.replace(/[&<>"']/g, (c) => ENTIDADES[c]);

const RE_VALLA = /^\s*```\s*([\w+#.-]*)\s*$/;
const RE_TITULO = /^(#{1,4})\s+(.*)$/;
const RE_SEPARADOR = /^\s*(-{3,}|\*{3,})\s*$/;
const RE_CITA = /^\s*>/;
const RE_LISTA = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/;
const RE_FILA_TABLA = /^\s*\|.*\|\s*$/;
const RE_SEPARADOR_TABLA = /^\s*\|?\s*:?-{2,}/;

function enLinea(escapado: string): string {
  const codigos: string[] = [];
  let texto = escapado.replace(/`([^`\n]+)`/g, (_, codigo: string) => `\u0000${codigos.push(codigo) - 1}\u0000`);
  texto = texto
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
    )
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<em>$2</em>')
    .replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
  return texto.replace(/\u0000(\d+)\u0000/g, (_, i: string) => `<code>${codigos[Number(i)]}</code>`);
}

const linea = (texto: string): string => enLinea(escapar(texto));

function esInicioDeBloque(actual: string, siguiente = ''): boolean {
  return (
    RE_VALLA.test(actual) ||
    RE_TITULO.test(actual) ||
    RE_SEPARADOR.test(actual) ||
    RE_CITA.test(actual) ||
    RE_LISTA.test(actual) ||
    (RE_FILA_TABLA.test(actual) && RE_SEPARADOR_TABLA.test(siguiente))
  );
}

export interface MarkdownResult {
  html: string;
  sugerencias: string[];
}

export function renderMarkdown(fuente: string, enStreaming = false): MarkdownResult {
  let texto = (fuente ?? '').replace(/\r\n/g, '\n');
  const sugerencias: string[] = [];

  texto = texto.replace(/\[\[\s*sugerencias\s*:([^\]]*)\]\]/gi, (_, lista: string) => {
    sugerencias.push(
      ...lista
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean),
    );
    return '';
  });
  if (enStreaming) {
    texto = texto.replace(/\[\[[^\]]*\]?$/, '');
  }

  const lineas = texto.trimEnd().split('\n');
  const html: string[] = [];
  let i = 0;

  while (i < lineas.length) {
    const actual = lineas[i];

    const valla = actual.match(RE_VALLA);
    if (valla) {
      const cuerpo: string[] = [];
      i++;
      while (i < lineas.length && !/^\s*```\s*$/.test(lineas[i])) {
        cuerpo.push(lineas[i++]);
      }
      i++;
      html.push(
        `<pre class="overflow-x-auto rounded-xl bg-pine-950 p-3 text-xs text-pine-50"><code>${escapar(
          cuerpo.join('\n'),
        )}</code></pre>`,
      );
      continue;
    }

    if (!actual.trim()) {
      i++;
      continue;
    }

    const titulo = actual.match(RE_TITULO);
    if (titulo) {
      html.push(`<p class="mt-2 mb-1 font-semibold text-pine-900">${linea(titulo[2])}</p>`);
      i++;
      continue;
    }

    if (RE_SEPARADOR.test(actual)) {
      html.push('<hr class="my-2 border-sage-200">');
      i++;
      continue;
    }

    if (RE_CITA.test(actual)) {
      const citas: string[] = [];
      while (i < lineas.length && RE_CITA.test(lineas[i])) {
        citas.push(lineas[i++].replace(/^\s*>\s?/, ''));
      }
      html.push(
        `<blockquote class="my-1 border-l-2 border-pine-300 pl-3 text-pine-700">${citas
          .map(linea)
          .join('<br>')}</blockquote>`,
      );
      continue;
    }

    if (RE_FILA_TABLA.test(actual) && RE_SEPARADOR_TABLA.test(lineas[i + 1] ?? '')) {
      const celdas = (fila: string): string[] =>
        fila
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => linea(c.trim()));
      const cabecera = celdas(actual);
      i += 2;
      const filas: string[][] = [];
      while (i < lineas.length && RE_FILA_TABLA.test(lineas[i])) {
        filas.push(celdas(lineas[i++]));
      }
      html.push(
        `<div class="my-2 overflow-x-auto"><table class="w-full text-left text-xs">` +
          `<thead class="bg-sage-100 text-pine-700"><tr>${cabecera
            .map((c) => `<th class="px-2 py-1 font-semibold">${c}</th>`)
            .join('')}</tr></thead><tbody>${filas
            .map(
              (fila) =>
                `<tr class="border-t border-sage-200">${fila
                  .map((c) => `<td class="px-2 py-1">${c}</td>`)
                  .join('')}</tr>`,
            )
            .join('')}</tbody></table></div>`,
      );
      continue;
    }

    const lista = actual.match(RE_LISTA);
    if (lista) {
      const ordenada = /\d/.test(lista[2]);
      const items: string[] = [];
      while (i < lineas.length) {
        const item = lineas[i].match(RE_LISTA);
        if (!item) {
          break;
        }
        items.push(`<li class="ml-4 list-outside">${linea(item[3])}</li>`);
        i++;
      }
      const etiqueta = ordenada ? 'ol' : 'ul';
      const clase = ordenada ? 'list-decimal' : 'list-disc';
      html.push(`<${etiqueta} class="my-1 space-y-0.5 ${clase}">${items.join('')}</${etiqueta}>`);
      continue;
    }

    const parrafo = [lineas[i++]];
    while (i < lineas.length && lineas[i].trim() && !esInicioDeBloque(lineas[i], lineas[i + 1])) {
      parrafo.push(lineas[i++]);
    }
    html.push(`<p class="my-1">${parrafo.map(linea).join('<br>')}</p>`);
  }

  return { html: html.join(''), sugerencias };
}
