import { Injectable, inject } from '@angular/core';
import { Observable, catchError, finalize, shareReplay, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { SessionStore } from '../auth/session.store';
import { TokenResponse } from '../models/auth.models';

@Injectable({ providedIn: 'root' })
export class TokenRefreshService {
  private readonly authService = inject(AuthService);
  private readonly session = inject(SessionStore);

  private inFlight: Observable<TokenResponse> | null = null;

  refresh(): Observable<TokenResponse> {
    if (this.inFlight) {
      return this.inFlight;
    }

    const refreshToken = this.session.refreshToken();
    if (!refreshToken) {
      return throwError(() => new Error('No existe un token de refresco'));
    }

    this.inFlight = this.authService.refresh(refreshToken).pipe(
      catchError((error) => {
        this.authService.endSession();
        return throwError(() => error);
      }),
      finalize(() => {
        this.inFlight = null;
      }),
      shareReplay({ bufferSize: 1, refCount: true }),
    );

    return this.inFlight;
  }
}
