import { Injectable, signal } from '@angular/core';
import { AssistantFormContext, AssistantFormField } from '../models/assistant.models';

/**
 * Puente entre las pantallas con formulario y el asistente.
 *
 * Una pantalla se registra diciendo que campos tiene y como escribir en ellos; el asistente
 * entonces puede redactar directamente ahi. Siempre queda la opcion de deshacer.
 */
export interface AssistantFormHandle {
  nombre: string;
  descripcion?: string;
  campos: AssistantFormField[];
  /** Lee el contenido actual de un campo. */
  leer: (campo: string) => string;
  /** Escribe el contenido en el campo. */
  escribir: (campo: string, valor: string) => void;
}

@Injectable({ providedIn: 'root' })
export class AssistantFormsService {
  private readonly activo = signal<AssistantFormHandle | null>(null);
  private ultimoCambio: { campo: string; anterior: string }[] = [];

  readonly disponible = signal(false);

  /** La pantalla llama a esto al abrir el formulario y usa la funcion devuelta al cerrarlo. */
  registrar(handle: AssistantFormHandle): () => void {
    this.activo.set(handle);
    this.disponible.set(true);
    return () => {
      if (this.activo() === handle) {
        this.activo.set(null);
        this.disponible.set(false);
        this.ultimoCambio = [];
      }
    };
  }

  /** Contexto que viaja al backend para que el modelo sepa que campos puede llenar. */
  contexto(): AssistantFormContext | null {
    const handle = this.activo();
    if (!handle) {
      return null;
    }
    return {
      nombre: handle.nombre,
      descripcion: handle.descripcion,
      campos: handle.campos.map((campo) => ({
        ...campo,
        valorActual: handle.leer(campo.campo),
      })),
    };
  }

  /** Escribe lo que redacto el asistente y guarda lo anterior por si quieren deshacer. */
  aplicar(valores: { campo: string; valor: string }[]): string[] {
    const handle = this.activo();
    if (!handle) {
      return [];
    }
    const permitidos = new Set(handle.campos.map((campo) => campo.campo));
    this.ultimoCambio = [];
    const escritos: string[] = [];

    for (const { campo, valor } of valores) {
      if (!permitidos.has(campo)) {
        continue;
      }
      this.ultimoCambio.push({ campo, anterior: handle.leer(campo) });
      handle.escribir(campo, valor);
      escritos.push(handle.campos.find((c) => c.campo === campo)?.etiqueta ?? campo);
    }
    return escritos;
  }

  puedeDeshacer(): boolean {
    return this.ultimoCambio.length > 0 && this.activo() !== null;
  }

  deshacer(): void {
    const handle = this.activo();
    if (!handle) {
      return;
    }
    for (const { campo, anterior } of this.ultimoCambio) {
      handle.escribir(campo, anterior);
    }
    this.ultimoCambio = [];
  }
}
