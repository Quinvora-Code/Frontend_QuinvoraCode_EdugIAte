import { RoleCode } from './identity.models';

export interface AssistantStatus {
  disponible: boolean;
  motivo?: string | null;
  rol: RoleCode;
  puedeProponer: boolean;
  puedeConfirmar: boolean;
  puedeConsultarDatos: boolean;
  puedeAnuncios: boolean;
  puedeTrabajos: boolean;
  alcanceDatos: string;
}

export type AssistantActionType = 'ANNOUNCEMENT' | 'ASSIGNMENT';
export type AssistantActionStatus = 'PENDING' | 'CONFIRMED' | 'DISCARDED' | 'FAILED' | 'EXPIRED';

export interface AssistantAction {
  id: number;
  tipo: AssistantActionType;
  resumen: string;
  detalle: Record<string, unknown>;
  estado: AssistantActionStatus;
  entidadCreada?: number | null;
  error?: string | null;
  creadoEn: string;
}

export interface AssistantFormField {
  campo: string;
  etiqueta?: string;
  tipo?: string;
  valorActual?: string;
  ayuda?: string;
}

export interface AssistantFormContext {
  nombre: string;
  descripcion?: string;
  campos: AssistantFormField[];
}

export interface AssistantPageContext {
  ruta?: string;
  titulo?: string;
  modulo?: string;
  seleccion?: string;
  cursoAsignacionId?: number | null;
  formulario?: AssistantFormContext | null;
}

export interface AssistantChatRequest {
  mensaje: string;
  historial: { rol: 'user' | 'model'; texto: string }[];
  contexto: AssistantPageContext;
  profundo: boolean;
}

export interface AssistantDataResult {
  motivo: string;
  columnas: string[];
  filas: Record<string, string>[];
  total: number;
  truncado: boolean;
}

export interface AssistantFormFill {
  campos: { campo: string; valor: string }[];
  explicacion?: string;
}

export type AssistantEvent =
  | { t: 'texto'; v: string }
  | { t: 'datos'; v: AssistantDataResult }
  | { t: 'formulario'; v: AssistantFormFill }
  | { t: 'accion'; v: AssistantAction }
  | { t: 'error'; v: string }
  | { t: 'fin'; v: { modelo: string; ms: number; primerTokenMs: number } };
