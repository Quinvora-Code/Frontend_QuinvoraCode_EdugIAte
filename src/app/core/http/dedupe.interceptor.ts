import { HttpEvent, HttpInterceptorFn } from '@angular/common/http';
import { Observable, finalize, share } from 'rxjs';

const inFlight = new Map<string, Observable<HttpEvent<unknown>>>();

export const dedupeInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.method === 'GET' || request.body instanceof FormData) {
    return next(request);
  }

  const key = `${request.method} ${request.urlWithParams} ${JSON.stringify(request.body ?? null)}`;
  const pending = inFlight.get(key);
  if (pending) {
    return pending;
  }

  const shared = next(request).pipe(
    finalize(() => inFlight.delete(key)),
    share(),
  );
  inFlight.set(key, shared);
  return shared;
};
