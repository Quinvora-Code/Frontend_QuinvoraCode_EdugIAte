import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthenticatedUser,
  ChangePasswordRequest,
  LoginRequest,
  TokenResponse,
} from '../models/auth.models';
import { MessageResponse } from '../models/api.models';
import { ResponseCache } from '../http/response-cache';
import { SessionStore } from './session.store';

const UNEXPECTED_RESPONSE =
  'El servidor no devolvio una sesion valida. Revisa que el portal apunte al API correcto.';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly cache = inject(ResponseCache);
  private readonly baseUrl = `${environment.apiUrl}/auth`;

  login(request: LoginRequest): Observable<TokenResponse> {
    return this.http
      .post<TokenResponse>(`${this.baseUrl}/login`, request)
      .pipe(map((response) => this.store(response)));
  }

  refresh(refreshToken: string): Observable<TokenResponse> {
    return this.http
      .post<TokenResponse>(`${this.baseUrl}/refresh`, { refreshToken })
      .pipe(map((response) => this.store(response)));
  }

  me(): Observable<AuthenticatedUser> {
    return this.http.get<AuthenticatedUser>(`${this.baseUrl}/me`).pipe(
      map((user) => {
        if (!user?.role) {
          throw new Error(UNEXPECTED_RESPONSE);
        }
        this.session.updateUser(user);
        return user;
      }),
    );
  }

  changePassword(request: ChangePasswordRequest): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.baseUrl}/change-password`, request);
  }

  logout(): void {
    const refreshToken = this.session.refreshToken();
    if (refreshToken) {
      this.http.post(`${this.baseUrl}/logout`, { refreshToken }).subscribe({
        error: () => undefined,
      });
    }
    this.endSession();
  }

  private store(response: TokenResponse): TokenResponse {
    if (!response?.accessToken || !response?.user) {
      throw new Error(UNEXPECTED_RESPONSE);
    }
    this.session.save(response);
    return response;
  }

  endSession(redirectTo: string = '/login'): void {
    this.session.clear();
    this.cache.clear();
    void this.router.navigateByUrl(redirectTo);
  }
}
