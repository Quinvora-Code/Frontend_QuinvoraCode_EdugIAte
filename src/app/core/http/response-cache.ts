import { Injectable, inject } from '@angular/core';
import { Observable, catchError, shareReplay, throwError } from 'rxjs';
import { SessionStore } from '../auth/session.store';

interface Entry {
  expires: number;
  value: Observable<unknown>;
}

/**
 * Reutiliza por unos minutos las respuestas de consultas que casi no cambian (cursos y horario del
 * usuario, grados). Al navegar entre paginas ya no se vuelven a pedir al servidor. Las entradas se
 * separan por usuario y se borran al cerrar sesion.
 */
@Injectable({ providedIn: 'root' })
export class ResponseCache {
  private readonly session = inject(SessionStore);
  private readonly entries = new Map<string, Entry>();

  get<T>(key: string, ttlMs: number, load: () => Observable<T>): Observable<T> {
    const scoped = `${this.session.user()?.id ?? 'anonimo'}:${key}`;
    const now = Date.now();
    const hit = this.entries.get(scoped);
    if (hit && hit.expires > now) {
      return hit.value as Observable<T>;
    }
    const value = load().pipe(
      catchError((error) => {
        this.entries.delete(scoped);
        return throwError(() => error);
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.entries.set(scoped, { expires: now + ttlMs, value });
    return value;
  }

  clear(): void {
    this.entries.clear();
  }
}
