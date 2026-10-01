import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { AssistantService } from '../../../core/api/assistant.service';
import { AssistantFormsService } from '../../../core/assistant/assistant-forms.service';
import { SessionStore } from '../../../core/auth/session.store';
import { ToastService } from '../../../core/ui/toast.service';
import {
  AssistantAction,
  AssistantDataResult,
  AssistantEvent,
  AssistantStatus,
} from '../../../core/models/assistant.models';
import { RoleCode } from '../../../core/models/identity.models';
import { renderMarkdown } from './markdown';

interface Burbuja {
  rol: 'user' | 'bot';
  texto: string;
  html?: string;
  sugerencias?: string[];
  datos?: AssistantDataResult[];
  acciones?: AssistantAction[];
  formulario?: { campos: string[]; explicacion?: string };
  error?: boolean;
  enCurso?: boolean;
}

interface Atajo {
  emoji: string;
  titulo: string;
  detalle: string;
  mensaje: string;
}

const ATAJOS: Record<RoleCode, Atajo[]> = {
  ESTUDIANTE: [
    {
      emoji: '📚',
      titulo: '¿Cómo empiezo mi tarea?',
      detalle: 'Te doy una guía paso a paso',
      mensaje: 'Tengo una tarea y no sé por dónde empezar. Guíame paso a paso sin hacérmela.',
    },
    {
      emoji: '📤',
      titulo: '¿Cómo entrego un trabajo?',
      detalle: 'Te llevo por el portal',
      mensaje: '¿Cómo entrego un trabajo en el portal?',
    },
    {
      emoji: '💡',
      titulo: 'Explícame un tema',
      detalle: 'Con ejemplos sencillos',
      mensaje: 'Explícame un tema de clase con ejemplos sencillos. Te digo cuál.',
    },
    {
      emoji: '🗓️',
      titulo: '¿Dónde veo mis notas?',
      detalle: 'Notas, horario y asistencias',
      mensaje: '¿Dónde veo mis notas, mi horario y mis asistencias?',
    },
  ],
  DOCENTE: [
    {
      emoji: '📣',
      titulo: 'Redacta un anuncio',
      detalle: 'Para tu salón, listo para revisar',
      mensaje: 'Ayúdame a redactar un anuncio para mi salón.',
    },
    {
      emoji: '📝',
      titulo: 'Instrucciones de un trabajo',
      detalle: 'Claras y con criterios',
      mensaje: 'Escribe las instrucciones de un trabajo con criterios de evaluación.',
    },
    {
      emoji: '⏰',
      titulo: 'Programa una publicación',
      detalle: 'Se publica sola a la hora',
      mensaje: 'Quiero programar un anuncio para que se publique el lunes a las 8:00 a. m.',
    },
    {
      emoji: '✅',
      titulo: '¿Cómo registro asistencia?',
      detalle: 'Paso a paso en el portal',
      mensaje: '¿Cómo registro la asistencia de mi clase?',
    },
  ],
  SECRETARIA: [
    {
      emoji: '👥',
      titulo: '¿Cuántos alumnos hay?',
      detalle: 'Matrícula por grado y salón',
      mensaje: '¿Cuántos alumnos matriculados hay este año por grado?',
    },
    {
      emoji: '📣',
      titulo: 'Redacta un comunicado',
      detalle: 'Institucional y formal',
      mensaje: 'Ayúdame a redactar un comunicado institucional.',
    },
    {
      emoji: '🔎',
      titulo: 'Busca en los datos',
      detalle: 'Sin entrar a cada vista',
      mensaje: '¿Qué alumnos siguen sin matrícula este año?',
    },
    {
      emoji: '⬆️',
      titulo: '¿Cómo promuevo un salón?',
      detalle: 'Promoción masiva',
      mensaje: '¿Cómo promuevo a todo un salón al siguiente grado?',
    },
  ],
  DIRECTOR: [
    {
      emoji: '📊',
      titulo: 'Resumen de matrícula',
      detalle: 'Por grado y sección',
      mensaje: 'Dame un resumen de la matrícula de este año por grado y sección.',
    },
    {
      emoji: '📉',
      titulo: 'Asistencia de la semana',
      detalle: 'Faltas y tardanzas',
      mensaje: '¿Cómo va la asistencia de esta semana? Muéstrame faltas y tardanzas.',
    },
    {
      emoji: '👩‍🏫',
      titulo: 'Carga de docentes',
      detalle: 'Cursos y salones a cargo',
      mensaje: '¿Qué docentes tienen más cursos asignados?',
    },
    {
      emoji: '📣',
      titulo: 'Comunicado institucional',
      detalle: 'Redactar y programar',
      mensaje: 'Redacta un comunicado institucional y prográmalo para mañana a las 7:30 a. m.',
    },
  ],
};

@Component({
  selector: 'app-assistant-widget',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      @keyframes coxi-entrada {
        from {
          opacity: 0;
          transform: translateY(18px) scale(0.92);
        }
        to {
          opacity: 1;
          transform: none;
        }
      }
      @keyframes coxi-pulso {
        0% {
          transform: scale(1);
          opacity: 0.5;
        }
        100% {
          transform: scale(1.7);
          opacity: 0;
        }
      }
      @keyframes coxi-salto {
        0%,
        60%,
        100% {
          transform: translateY(0);
          opacity: 0.5;
        }
        30% {
          transform: translateY(-5px);
          opacity: 1;
        }
      }
      .coxi-panel {
        animation: coxi-entrada 0.38s cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      .coxi-mensaje {
        animation: coxi-entrada 0.3s cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      .coxi-halo::after {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: 9999px;
        border: 2px solid var(--color-pine-400);
        animation: coxi-pulso 2.6s ease-out infinite;
      }
      .coxi-punto {
        animation: coxi-salto 1.2s ease-in-out infinite;
      }
      @media (prefers-reduced-motion: reduce) {
        .coxi-panel,
        .coxi-mensaje,
        .coxi-halo::after,
        .coxi-punto {
          animation: none;
        }
      }
    `,
  ],
  template: `
    @if (estado()?.disponible) {
      @if (!abierto()) {
        <div class="fixed bottom-5 right-5 z-[60] flex items-end gap-3 sm:bottom-6 sm:right-6">
          @if (saludo()) {
            <button
              type="button"
              (click)="abrir()"
              class="coxi-panel max-w-56 rounded-2xl rounded-br-sm bg-surface px-4 py-3 text-left text-sm shadow-lg ring-1 ring-pine-900/10"
            >
              <span class="block font-semibold text-pine-800">¡Hola{{ nombre() }}! 👋</span>
              <span class="text-pine-600">{{ invitacion() }}</span>
            </button>
          }
          <button
            type="button"
            (click)="abrir()"
            [class.coxi-halo]="saludo()"
            class="relative grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-pine-500 to-pine-700 text-2xl text-white shadow-xl transition hover:scale-105 active:scale-95"
            aria-label="Abrir el asistente Coxi"
          >
            🎓
            @if (pendientes() > 0) {
              <span
                class="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-sun-400 px-1 text-xs font-bold text-sun-900 ring-2 ring-canvas"
                >{{ pendientes() }}</span
              >
            }
          </button>
        </div>
      } @else {
        <section
          class="coxi-panel fixed z-[60] flex flex-col overflow-hidden rounded-3xl bg-surface shadow-2xl ring-1 ring-pine-900/10"
          [class]="expandido() ? panelExpandido : panelNormal"
          role="dialog"
          aria-label="Asistente Coxi"
        >
          <header class="flex items-center gap-3 bg-gradient-to-r from-pine-700 to-pine-500 px-4 py-3 text-white">
            <div class="grid h-10 w-10 place-items-center rounded-2xl bg-sun-300 text-xl shadow-inner">🎓</div>
            <div class="min-w-0 flex-1">
              <p class="flex items-center gap-2 font-display text-base font-semibold leading-tight">
                Coxi
                <span class="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold tracking-wide">IA</span>
              </p>
              <p class="truncate text-xs text-pine-100">{{ subtitulo() }}</p>
            </div>
            <button type="button" (click)="nuevaConversacion()" class="rounded-xl p-2 transition hover:bg-white/15" title="Nueva conversación">✏️</button>
            <button type="button" (click)="expandido.set(!expandido())" class="hidden rounded-xl p-2 transition hover:bg-white/15 sm:block" [title]="expandido() ? 'Reducir' : 'Ampliar'">
              {{ expandido() ? '⤡' : '⤢' }}
            </button>
            <button type="button" (click)="abierto.set(false)" class="rounded-xl p-2 transition hover:bg-white/15" title="Minimizar">✕</button>
          </header>

          <p class="flex items-center gap-2 bg-mint-100 px-4 py-2 text-xs text-mint-600">
            <span>📍</span>
            <span class="truncate">{{ contextoVisible() }}</span>
          </p>

          <div #lista class="flex-1 space-y-3 overflow-y-auto bg-canvas px-4 py-4">
            @if (mensajes().length === 0) {
              <div class="coxi-mensaje space-y-3 text-center">
                <div class="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-pine-400 to-pine-600 text-3xl text-white shadow-lg">🎓</div>
                <div>
                  <p class="font-display text-lg font-semibold text-pine-900">¡Hola{{ nombre() }}!</p>
                  <p class="mx-auto max-w-72 text-sm text-pine-600">{{ presentacion() }}</p>
                </div>
                <div class="grid gap-2 text-left sm:grid-cols-2">
                  @for (atajo of atajos(); track atajo.titulo) {
                    <button
                      type="button"
                      (click)="enviar(atajo.mensaje)"
                      class="rounded-2xl bg-surface p-3 text-left shadow-sm ring-1 ring-sage-200 transition hover:-translate-y-0.5 hover:ring-pine-400"
                    >
                      <span class="text-lg">{{ atajo.emoji }}</span>
                      <span class="mt-1 block text-sm font-semibold text-pine-800">{{ atajo.titulo }}</span>
                      <span class="block text-xs text-pine-500">{{ atajo.detalle }}</span>
                    </button>
                  }
                </div>
              </div>
            }

            @for (burbuja of mensajes(); track $index) {
              @if (burbuja.rol === 'user') {
                <div class="coxi-mensaje flex justify-end">
                  <p class="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-pine-600 px-4 py-2 text-sm text-white shadow-sm">{{ burbuja.texto }}</p>
                </div>
              } @else {
                <div class="coxi-mensaje flex gap-2">
                  <div class="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-pine-100 text-sm">🎓</div>
                  <div class="min-w-0 flex-1 space-y-2">
                    @if (burbuja.enCurso && !burbuja.texto) {
                      <div class="inline-flex gap-1 rounded-2xl rounded-tl-sm bg-surface px-4 py-3 shadow-sm ring-1 ring-sage-200">
                        <span class="coxi-punto h-2 w-2 rounded-full bg-pine-500"></span>
                        <span class="coxi-punto h-2 w-2 rounded-full bg-pine-500" style="animation-delay:.15s"></span>
                        <span class="coxi-punto h-2 w-2 rounded-full bg-pine-500" style="animation-delay:.3s"></span>
                      </div>
                    } @else {
                      <div
                        class="rounded-2xl rounded-tl-sm px-4 py-3 text-sm shadow-sm ring-1"
                        [class]="burbuja.error ? 'bg-blush-100 text-blush-700 ring-blush-200' : 'bg-surface text-pine-800 ring-sage-200'"
                        [innerHTML]="burbuja.html"
                      ></div>
                    }

                    @if (burbuja.formulario) {
                      <div class="rounded-2xl bg-lime-100 px-3 py-2 text-xs text-lime-700 ring-1 ring-lime-200">
                        <p class="font-semibold">✍️ Escribí en el formulario: {{ burbuja.formulario.campos.join(', ') }}</p>
                        @if (puedeDeshacer()) {
                          <button type="button" (click)="deshacer()" class="mt-1 font-semibold underline">Deshacer</button>
                        }
                      </div>
                    }

                    @for (dato of burbuja.datos ?? []; track $index) {
                      <div class="overflow-hidden rounded-2xl bg-surface text-xs shadow-sm ring-1 ring-sage-200">
                        <p class="bg-sage-100 px-3 py-1.5 font-semibold text-pine-700">🔎 {{ dato.motivo || 'Consulta a la base de datos' }}</p>
                        <div class="max-h-56 overflow-auto">
                          <table class="w-full text-left">
                            <thead class="bg-canvas text-pine-600">
                              <tr>
                                @for (columna of dato.columnas; track columna) {
                                  <th class="px-2 py-1 font-semibold">{{ columna }}</th>
                                }
                              </tr>
                            </thead>
                            <tbody>
                              @for (fila of dato.filas; track $index) {
                                <tr class="border-t border-sage-200">
                                  @for (columna of dato.columnas; track columna) {
                                    <td class="px-2 py-1">{{ fila[columna] }}</td>
                                  }
                                </tr>
                              }
                            </tbody>
                          </table>
                        </div>
                        <p class="px-3 py-1 text-pine-500">{{ dato.total }} fila(s){{ dato.truncado ? ' · resultado recortado' : '' }}</p>
                      </div>
                    }

                    @for (accion of burbuja.acciones ?? []; track accion.id) {
                      <div class="rounded-2xl bg-sun-100 p-3 text-xs ring-1 ring-sun-200">
                        <p class="font-semibold text-sun-900">{{ accion.tipo === 'ANNOUNCEMENT' ? '📣 Anuncio propuesto' : '📝 Trabajo propuesto' }}</p>
                        <p class="mt-0.5 text-pine-700">{{ accion.resumen }}</p>
                        @if (detalleProgramado(accion)) {
                          <p class="mt-0.5 text-pine-600">⏰ Se publica solo el {{ detalleProgramado(accion) }}</p>
                        }
                        @if (accion.estado === 'PENDING') {
                          <div class="mt-2 flex gap-2">
                            <button type="button" (click)="confirmar(accion)" class="rounded-lg bg-pine-600 px-3 py-1.5 font-semibold text-white transition hover:bg-pine-700">Confirmar</button>
                            <button type="button" (click)="descartar(accion)" class="rounded-lg bg-surface px-3 py-1.5 font-semibold text-pine-700 ring-1 ring-sage-200 transition hover:ring-pine-400">Descartar</button>
                          </div>
                        } @else {
                          <p class="mt-1 font-semibold text-pine-700">{{ etiquetaEstado(accion) }}</p>
                        }
                      </div>
                    }

                    @if (burbuja.sugerencias?.length) {
                      <div class="flex flex-wrap gap-1.5">
                        @for (sugerencia of burbuja.sugerencias; track sugerencia) {
                          <button
                            type="button"
                            (click)="enviar(sugerencia)"
                            class="rounded-full bg-surface px-3 py-1 text-xs text-pine-700 ring-1 ring-sage-200 transition hover:ring-pine-400"
                          >
                            {{ sugerencia }}
                          </button>
                        }
                      </div>
                    }
                  </div>
                </div>
              }
            }
          </div>

          <footer class="border-t border-sage-200 bg-surface px-3 py-2.5">
            <div class="rounded-2xl bg-canvas px-3 py-2 ring-1 ring-sage-200 focus-within:ring-2 focus-within:ring-pine-400">
              <textarea
                [value]="entrada()"
                (input)="entrada.set($any($event.target).value)"
                (keydown)="alEscribir($event)"
                rows="1"
                [placeholder]="marcador()"
                class="max-h-28 w-full resize-none bg-transparent text-sm text-pine-800 outline-none placeholder:text-pine-400"
              ></textarea>
              <div class="mt-1 flex items-center justify-between">
                <div class="inline-flex rounded-lg bg-sage-100 p-0.5 text-xs">
                  <button type="button" (click)="profundo.set(false)" [class]="profundo() ? modoInactivo : modoActivo">⚡ Rápido</button>
                  <button type="button" (click)="profundo.set(true)" [class]="profundo() ? modoActivo : modoInactivo">🧠 Detallado</button>
                </div>
                <button
                  type="button"
                  (click)="enCurso() ? detener() : enviar()"
                  [disabled]="!enCurso() && !entrada().trim()"
                  class="grid h-9 w-9 place-items-center rounded-xl bg-pine-600 text-white transition hover:bg-pine-700 disabled:opacity-40"
                  [title]="enCurso() ? 'Detener' : 'Enviar'"
                >
                  {{ enCurso() ? '■' : '➤' }}
                </button>
              </div>
            </div>
            <p class="mt-1.5 text-center text-[11px] text-pine-400">{{ pie() }}</p>
          </footer>
        </section>
      }
    }
  `,
})
export class AssistantWidget implements OnInit, OnDestroy {
  private readonly assistant = inject(AssistantService);
  private readonly forms = inject(AssistantFormsService);
  private readonly session = inject(SessionStore);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly navegador = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly lista = viewChild<ElementRef<HTMLDivElement>>('lista');
  private control: AbortController | null = null;

  protected readonly panelNormal =
    'bottom-4 right-4 left-4 h-[min(34rem,calc(100dvh-6rem))] sm:left-auto sm:bottom-6 sm:right-6 sm:w-[25rem]';
  protected readonly panelExpandido =
    'bottom-4 right-4 left-4 top-4 sm:bottom-6 sm:right-6 sm:top-6 sm:left-auto sm:w-[min(52rem,calc(100vw-3rem))]';
  protected readonly modoActivo = 'rounded-md bg-surface px-2 py-1 font-semibold text-pine-800 shadow-sm';
  protected readonly modoInactivo = 'rounded-md px-2 py-1 text-pine-500';

  protected readonly estado = signal<AssistantStatus | null>(null);
  protected readonly abierto = signal(false);
  protected readonly expandido = signal(false);
  protected readonly saludo = signal(false);
  protected readonly mensajes = signal<Burbuja[]>([]);
  protected readonly pendientes = signal(0);
  protected readonly profundo = signal(false);
  protected readonly enCurso = signal(false);
  protected readonly entrada = signal('');

  protected readonly nombre = computed(() => {
    const completo = this.session.user()?.fullName ?? '';
    const primero = completo.split(' ')[0] ?? '';
    return primero ? `, ${primero.charAt(0) + primero.slice(1).toLowerCase()}` : '';
  });

  protected readonly atajos = computed(() => ATAJOS[this.estado()?.rol ?? 'ESTUDIANTE'] ?? ATAJOS.ESTUDIANTE);

  protected readonly subtitulo = computed(() => {
    const estado = this.estado();
    if (!estado) {
      return 'Tu asistente del portal';
    }
    return estado.puedeConsultarDatos ? 'Puedo consultar datos y redactar' : 'Tu asistente del portal';
  });

  protected readonly presentacion = computed(() => {
    switch (this.estado()?.rol) {
      case 'ESTUDIANTE':
        return 'Te oriento en el portal y te acompaño en tus trabajos. Te guío, no los hago por ti.';
      case 'DOCENTE':
        return 'Redacto tus anuncios y trabajos, los programo y te ayudo con el portal.';
      case 'SECRETARIA':
        return 'Consulto los datos del colegio y redacto tus comunicados.';
      default:
        return 'Pregúntame cualquier dato del colegio o pídeme que redacte un comunicado.';
    }
  });

  protected readonly marcador = computed(() =>
    this.forms.disponible() ? 'Pídeme que redacte y lo escribo en el formulario…' : 'Escríbeme tu consulta…',
  );

  protected readonly pie = computed(() =>
    this.estado()?.rol === 'ESTUDIANTE'
      ? 'Coxi te guía, no hace tus tareas · Verifica lo importante'
      : 'Coxi puede equivocarse · Nada se publica sin tu confirmación',
  );

  protected readonly contextoVisible = computed(() => {
    const formulario = this.forms.contexto();
    if (formulario) {
      return `Puedo escribir en: ${formulario.nombre}`;
    }
    return `Estás en: ${this.router.url}`;
  });

  ngOnInit(): void {
    if (!this.navegador || !this.session.isAuthenticated()) {
      return;
    }
    this.assistant.status().subscribe({
      next: (estado) => {
        this.estado.set(estado);
        if (estado.disponible) {
          this.cargarPendientes();
          setTimeout(() => this.saludo.set(!sessionStorage.getItem('coxi.saludo')), 1500);
        }
      },
      error: () => undefined,
    });
  }

  ngOnDestroy(): void {
    this.control?.abort();
  }

  protected abrir(): void {
    this.abierto.set(true);
    this.saludo.set(false);
    if (this.navegador) {
      sessionStorage.setItem('coxi.saludo', '1');
    }
  }

  protected nuevaConversacion(): void {
    this.detener();
    this.mensajes.set([]);
  }

  protected alEscribir(evento: KeyboardEvent): void {
    if (evento.key === 'Enter' && !evento.shiftKey) {
      evento.preventDefault();
      this.enviar();
    }
  }

  protected enviar(texto?: string): void {
    const mensaje = (texto ?? this.entrada()).trim();
    if (!mensaje || this.enCurso()) {
      return;
    }
    this.abrir();
    this.entrada.set('');

    const historial = this.mensajes()
      .filter((burbuja) => !burbuja.error && burbuja.texto)
      .slice(-12)
      .map((burbuja) => ({ rol: burbuja.rol === 'user' ? ('user' as const) : ('model' as const), texto: burbuja.texto }));

    this.mensajes.update((lista) => [...lista, { rol: 'user', texto: mensaje }, { rol: 'bot', texto: '', enCurso: true }]);
    this.enCurso.set(true);
    this.desplazar();

    this.control = this.assistant.chat(
      {
        mensaje,
        historial,
        profundo: this.profundo(),
        contexto: {
          ruta: this.router.url,
          titulo: this.navegador ? document.title : undefined,
          formulario: this.forms.contexto(),
        },
      },
      {
        onEvent: (evento) => this.procesar(evento),
        onClose: (error) => {
          if (error) {
            this.actualizarUltimo((burbuja) => ({ ...burbuja, texto: error, html: `<p>${error}</p>`, error: true, enCurso: false }));
          } else {
            this.actualizarUltimo((burbuja) => ({ ...burbuja, enCurso: false }));
          }
          this.enCurso.set(false);
          this.desplazar();
        },
      },
    );
  }

  protected detener(): void {
    this.control?.abort();
    this.control = null;
    this.enCurso.set(false);
  }

  protected confirmar(accion: AssistantAction): void {
    this.assistant.confirm(accion.id).subscribe({
      next: (resultado) => {
        this.reemplazarAccion(resultado);
        this.cargarPendientes();
        this.toast.success(
          resultado.estado === 'CONFIRMED' ? 'Listo, lo dejé creado en el portal' : resultado.error ?? 'No se pudo completar',
        );
      },
      error: () => this.toast.error('No se pudo confirmar la acción'),
    });
  }

  protected descartar(accion: AssistantAction): void {
    this.assistant.discard(accion.id).subscribe({
      next: (resultado) => {
        this.reemplazarAccion(resultado);
        this.cargarPendientes();
      },
      error: () => this.toast.error('No se pudo descartar la acción'),
    });
  }

  protected puedeDeshacer(): boolean {
    return this.forms.puedeDeshacer();
  }

  protected deshacer(): void {
    this.forms.deshacer();
    this.toast.success('Restauré el texto anterior');
  }

  protected detalleProgramado(accion: AssistantAction): string {
    const valor = accion.detalle?.['programarPara'];
    if (typeof valor !== 'string' || !valor) {
      return '';
    }
    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime())
      ? valor
      : fecha.toLocaleString('es-PE', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  }

  protected etiquetaEstado(accion: AssistantAction): string {
    switch (accion.estado) {
      case 'CONFIRMED':
        return '✅ Creado en el portal';
      case 'DISCARDED':
        return '🗑️ Descartado';
      case 'FAILED':
        return `⚠️ ${accion.error ?? 'No se pudo crear'}`;
      default:
        return '⌛ Caducó sin confirmar';
    }
  }

  private procesar(evento: AssistantEvent): void {
    switch (evento.t) {
      case 'texto':
        this.actualizarUltimo((burbuja) => {
          const texto = burbuja.texto + evento.v;
          const { html, sugerencias } = renderMarkdown(texto, true);
          return { ...burbuja, texto, html, sugerencias, enCurso: true };
        });
        this.desplazar();
        break;
      case 'datos':
        this.actualizarUltimo((burbuja) => ({ ...burbuja, datos: [...(burbuja.datos ?? []), evento.v] }));
        break;
      case 'formulario': {
        const campos = this.forms.aplicar(evento.v.campos);
        this.actualizarUltimo((burbuja) => ({ ...burbuja, formulario: { campos, explicacion: evento.v.explicacion } }));
        break;
      }
      case 'accion':
        this.actualizarUltimo((burbuja) => ({ ...burbuja, acciones: [...(burbuja.acciones ?? []), evento.v] }));
        this.pendientes.update((valor) => valor + 1);
        break;
      case 'error':
        this.actualizarUltimo((burbuja) => ({
          ...burbuja,
          texto: burbuja.texto || evento.v,
          html: renderMarkdown(burbuja.texto || evento.v).html,
          error: !burbuja.texto,
          enCurso: false,
        }));
        break;
      case 'fin':
        this.actualizarUltimo((burbuja) => {
          const { html, sugerencias } = renderMarkdown(burbuja.texto);
          return { ...burbuja, html, sugerencias, enCurso: false };
        });
        break;
    }
  }

  private actualizarUltimo(transformar: (burbuja: Burbuja) => Burbuja): void {
    this.mensajes.update((lista) => {
      if (lista.length === 0) {
        return lista;
      }
      const copia = [...lista];
      copia[copia.length - 1] = transformar(copia[copia.length - 1]);
      return copia;
    });
  }

  private reemplazarAccion(actualizada: AssistantAction): void {
    this.mensajes.update((lista) =>
      lista.map((burbuja) =>
        burbuja.acciones?.some((accion) => accion.id === actualizada.id)
          ? {
              ...burbuja,
              acciones: burbuja.acciones.map((accion) => (accion.id === actualizada.id ? actualizada : accion)),
            }
          : burbuja,
      ),
    );
  }

  private cargarPendientes(): void {
    this.assistant.pendingActions().subscribe({
      next: (acciones) => this.pendientes.set(acciones.length),
      error: () => undefined,
    });
  }

  private desplazar(): void {
    if (!this.navegador) {
      return;
    }
    queueMicrotask(() => {
      const elemento = this.lista()?.nativeElement;
      if (elemento) {
        elemento.scrollTop = elemento.scrollHeight;
      }
    });
  }

  protected invitacion(): string {
    return this.forms.disponible() ? '¿Te ayudo a redactar esto?' : '¿En qué te ayudo hoy?';
  }
}
