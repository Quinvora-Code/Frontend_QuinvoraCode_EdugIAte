import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthenticatedUser,
  ChangePasswordRequest,
  LoginRequest,
  TokenResponse,
} from '../models/auth.models';
import { MessageResponse } from '../models/api.models';
import { SessionStore } from './session.store';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly baseUrl = `${environment.apiUrl}/auth`;

  login(request: LoginRequest): Observable<TokenResponse> {
    return this.http
      .post<TokenResponse>(`${this.baseUrl}/login`, request)
      .pipe(tap((response) => this.session.save(response)));
  }

  refresh(refreshToken: string): Observable<TokenResponse> {
    return this.http
      .post<TokenResponse>(`${this.baseUrl}/refresh`, { refreshToken })
      .pipe(tap((response) => this.session.save(response)));
  }

  me(): Observable<AuthenticatedUser> {
    return this.http
      .get<AuthenticatedUser>(`${this.baseUrl}/me`)
      .pipe(tap((user) => this.session.updateUser(user)));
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

  endSession(redirectTo: string = '/login'): void {
    this.session.clear();
    void this.router.navigateByUrl(redirectTo);
  }
}
