import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, finalize, of, shareReplay, switchMap, throwError, timer } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { isTokenExpiring } from '../auth/jwt';
import { SessionStore } from '../auth/session.store';
import { StoredSession, TokenResponse } from '../models/auth.models';

/** Tiempo para que la otra pestania termine de guardar la sesion que acaba de renovar. */
const ROTATION_SETTLE_MS = 1500;

@Injectable({ providedIn: 'root' })
export class TokenRefreshService {
  private readonly authService = inject(AuthService);
  private readonly session = inject(SessionStore);

  private inFlight: Observable<TokenResponse> | null = null;

  /**
   * Renueva la sesion una sola vez aunque fallen varias peticiones a la vez. Antes de pedir tokens nuevos
   * revisa si otra pestania ya lo hizo; si el API responde que el token ya se roto, espera a que esa
   * pestania guarde la sesion nueva y la adopta en lugar de cerrar la sesion de todas.
   */
  refresh(failedAccessToken?: string | null): Observable<TokenResponse> {
    if (this.inFlight) {
      return this.inFlight;
    }

    const stored = this.session.syncFromStorage();
    if (!stored?.refreshToken) {
      return throwError(() => new Error('No existe un token de refresco'));
    }
    if (failedAccessToken && stored.accessToken !== failedAccessToken && !isTokenExpiring(stored.accessToken)) {
      return of(asTokenResponse(stored));
    }

    this.inFlight = this.authService.refresh(stored.refreshToken).pipe(
      catchError((error) => this.recover(error, stored)),
      finalize(() => {
        this.inFlight = null;
      }),
      shareReplay({ bufferSize: 1, refCount: true }),
    );

    return this.inFlight;
  }

  private recover(error: unknown, used: StoredSession): Observable<TokenResponse> {
    const rotatedElsewhere =
      error instanceof HttpErrorResponse && error.status === 401 && error.error?.code === 'TOKEN_INVALID';
    const wait = rotatedElsewhere ? timer(ROTATION_SETTLE_MS) : of(0);
    return wait.pipe(
      switchMap(() => {
        const latest = this.session.syncFromStorage();
        if (latest && latest.refreshToken !== used.refreshToken && !isTokenExpiring(latest.accessToken)) {
          return of(asTokenResponse(latest));
        }
        this.authService.endSession();
        return throwError(() => error);
      }),
    );
  }
}

const asTokenResponse = (session: StoredSession): TokenResponse => ({
  accessToken: session.accessToken,
  refreshToken: session.refreshToken,
  tokenType: 'Bearer',
  expiresIn: 0,
  user: session.user,
});
