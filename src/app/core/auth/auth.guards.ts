import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { inject } from '@angular/core';
import { AccessService } from './access.service';
import { SessionStore } from './session.store';

const CHANGE_PASSWORD_PATH = '/cambiar-password';

export const authGuard: CanActivateFn = (_route, state): boolean | UrlTree => {
  const session = inject(SessionStore);
  const router = inject(Router);

  if (!session.isAuthenticated()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  if (session.mustChangePassword() && !state.url.startsWith(CHANGE_PASSWORD_PATH)) {
    return router.createUrlTree([CHANGE_PASSWORD_PATH]);
  }

  return true;
};

export const guestGuard: CanActivateFn = (): boolean | UrlTree => {
  const session = inject(SessionStore);
  const access = inject(AccessService);
  const router = inject(Router);

  return session.isAuthenticated() ? router.createUrlTree([access.landingPath()]) : true;
};

export const moduleGuard =
  (...moduleCodes: string[]): CanActivateFn =>
  (): boolean | UrlTree => {
    const access = inject(AccessService);
    const router = inject(Router);

    return access.canViewAny(...moduleCodes) ? true : router.createUrlTree(['/sin-acceso']);
  };
