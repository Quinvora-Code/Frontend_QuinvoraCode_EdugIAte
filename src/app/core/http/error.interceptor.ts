import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ApiErrorResponse } from '../models/api.models';
import { ToastService } from '../ui/toast.service';

const SILENT_CODES = ['VALIDATION_ERROR', 'INVALID_CREDENTIALS', 'TOKEN_EXPIRED', 'TOKEN_INVALID'];

export const extractApiError = (error: unknown): ApiErrorResponse | null => {
  if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
    const body = error.error as Partial<ApiErrorResponse>;
    if (body.code && body.message) {
      return body as ApiErrorResponse;
    }
  }
  return null;
};

export const errorMessageOf = (error: unknown, fallback = 'Ocurrio un error inesperado'): string => {
  const apiError = extractApiError(error);
  if (apiError) {
    return apiError.message;
  }
  if (error instanceof Error && !(error instanceof HttpErrorResponse) && error.message) {
    return error.message;
  }
  return fallback;
};

export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const toast = inject(ToastService);

  return next(request).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const apiError = extractApiError(error);
        const handledByCaller = request.method !== 'GET';

        if (error.status === 0) {
          toast.error('Sin conexion con el servidor', 'Verifique que el API este disponible');
        } else if (handledByCaller) {
          return throwError(() => error);
        } else if (apiError && !SILENT_CODES.includes(apiError.code)) {
          toast.error(apiError.message);
        } else if (!apiError && error.status >= 500) {
          toast.error('Error del servidor', `Codigo ${error.status}`);
        }
      }
      return throwError(() => error);
    }),
  );
};
