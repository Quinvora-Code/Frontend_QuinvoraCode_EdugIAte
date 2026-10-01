import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SessionStore } from '../auth/session.store';
import {
  AssistantAction,
  AssistantChatRequest,
  AssistantEvent,
  AssistantStatus,
} from '../models/assistant.models';

/** Lo que el widget necesita saber mientras llega la respuesta. */
export interface AssistantStreamHandlers {
  onEvent: (evento: AssistantEvent) => void;
  onClose: (error?: string) => void;
}

@Injectable({ providedIn: 'root' })
export class AssistantService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionStore);
  private readonly baseUrl = `${environment.apiUrl}/assistant`;

  status(): Observable<AssistantStatus> {
    return this.http.get<AssistantStatus>(`${this.baseUrl}/estado`);
  }

  pendingActions(): Observable<AssistantAction[]> {
    return this.http.get<AssistantAction[]>(`${this.baseUrl}/acciones`);
  }

  confirm(actionId: number): Observable<AssistantAction> {
    return this.http.post<AssistantAction>(`${this.baseUrl}/acciones/${actionId}/confirmar`, {});
  }

  discard(actionId: number): Observable<AssistantAction> {
    return this.http.post<AssistantAction>(`${this.baseUrl}/acciones/${actionId}/descartar`, {});
  }

  /**
   * Envia la consulta y entrega cada evento apenas llega. Devuelve el controlador para cortarla.
   * Se usa fetch porque HttpClient no expone la respuesta en streaming.
   */
  chat(request: AssistantChatRequest, handlers: AssistantStreamHandlers): AbortController {
    const control = new AbortController();

    void (async () => {
      try {
        const respuesta = await fetch(`${this.baseUrl}/chat`, {
          method: 'POST',
          signal: control.signal,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.session.accessToken() ?? ''}`,
          },
          body: JSON.stringify(request),
        });

        if (!respuesta.ok || !respuesta.body) {
          handlers.onClose(
            respuesta.status === 401
              ? 'Tu sesion expiro. Vuelve a iniciar sesion.'
              : 'No pude conectarme con el asistente.',
          );
          return;
        }

        const lector = respuesta.body.pipeThrough(new TextDecoderStream()).getReader();
        let pendiente = '';

        for (;;) {
          const { value, done } = await lector.read();
          if (done) {
            break;
          }
          pendiente += value;
          const lineas = pendiente.split('\n');
          pendiente = lineas.pop() ?? '';
          for (const linea of lineas) {
            this.emitir(linea, handlers);
          }
        }
        this.emitir(pendiente, handlers);
        handlers.onClose();
      } catch (error) {
        if (control.signal.aborted) {
          handlers.onClose();
          return;
        }
        handlers.onClose('Se interrumpio la conexion con el asistente.');
      }
    })();

    return control;
  }

  private emitir(linea: string, handlers: AssistantStreamHandlers): void {
    const texto = linea.trim();
    if (!texto) {
      return;
    }
    try {
      handlers.onEvent(JSON.parse(texto) as AssistantEvent);
    } catch {
      // fragmento incompleto o ilegible: se ignora
    }
  }
}
