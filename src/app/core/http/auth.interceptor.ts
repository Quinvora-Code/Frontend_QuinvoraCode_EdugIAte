import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { isTokenExpiring } from '../auth/jwt';
import { SessionStore } from '../auth/session.store';
import { TokenRefreshService } from './token-refresh.service';

const PUBLIC_PATHS = ['/auth/login', '/auth/refresh'];

const isPublic = (url: string): boolean => PUBLIC_PATHS.some((path) => url.includes(path));

const isApiRequest = (url: string): boolean => url.startsWith(environment.apiUrl);

const withToken = (request: HttpRequest<unknown>, token: string): HttpRequest<unknown> =>
  request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isApiRequest(request.url) || isPublic(request.url)) {
    return next(request);
  }

  const session = inject(SessionStore);
  const tokenRefresh = inject(TokenRefreshService);
  const token = session.accessToken();

  // Si el token esta por vencer se renueva antes de enviar: evita una tanda de 401 y sus reintentos
  if (token && session.refreshToken() && isTokenExpiring(token)) {
    return tokenRefresh
      .refresh(token)
      .pipe(switchMap((response) => next(withToken(request, response.accessToken))));
  }

  const authorized = token ? withToken(request, token) : request;

  return next(authorized).pipe(
    catchError((error: unknown) => {
      const unauthorized = error instanceof HttpErrorResponse && error.status === 401;
      if (!unauthorized || !session.refreshToken()) {
        return throwError(() => error);
      }
      return tokenRefresh
        .refresh(token)
        .pipe(switchMap((response) => next(withToken(request, response.accessToken))));
    }),
  );
};
