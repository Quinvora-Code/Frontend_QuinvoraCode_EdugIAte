import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AuthenticatedUser, StoredSession } from '../models/auth.models';
import { ModulePermission, RoleCode } from '../models/identity.models';

const STORAGE_KEY = 'iecmcr.session';

@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly browser = isPlatformBrowser(this.platformId);

  private readonly session = signal<StoredSession | null>(this.readFromStorage());

  readonly user = computed<AuthenticatedUser | null>(() => this.session()?.user ?? null);
  readonly accessToken = computed<string | null>(() => this.session()?.accessToken ?? null);
  readonly refreshToken = computed<string | null>(() => this.session()?.refreshToken ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);
  readonly role = computed<RoleCode | null>(() => this.user()?.role ?? null);
  readonly mustChangePassword = computed(() => this.user()?.mustChangePassword ?? false);

  readonly permissions = computed<Map<string, ModulePermission>>(() => {
    const modules = this.user()?.modules ?? [];
    return new Map(modules.map((module) => [module.code, module]));
  });

  constructor() {
    if (this.browser) {
      // Las pestanias comparten la sesion: si otra la renueva, esta adopta los tokens nuevos en vez de
      // intentar renovar con uno ya rotado (eso cerraba la sesion de todas las pestanias).
      window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY) {
          this.adopt(this.readFromStorage());
        }
      });
    }
  }

  /** Relee la sesion guardada por si otra pestania la renovo o la cerro. */
  syncFromStorage(): StoredSession | null {
    if (!this.browser) {
      return this.session();
    }
    const stored = this.readFromStorage();
    const current = this.session();
    if (stored?.accessToken !== current?.accessToken || stored?.refreshToken !== current?.refreshToken) {
      this.adopt(stored);
    }
    return stored;
  }

  save(session: StoredSession): void {
    this.session.set(session);
    this.writeToStorage(session);
  }

  updateUser(user: AuthenticatedUser): void {
    const current = this.session();
    if (!current) {
      return;
    }
    this.save({ ...current, user });
  }

  updateTokens(accessToken: string, refreshToken: string): void {
    const current = this.session();
    if (!current) {
      return;
    }
    this.save({ ...current, accessToken, refreshToken });
  }

  clear(): void {
    this.session.set(null);
    if (this.browser) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // el almacenamiento puede estar bloqueado por el navegador
      }
    }
  }

  private adopt(stored: StoredSession | null): void {
    const current = this.session();
    this.session.set(stored);
    // Otra pestania cerro la sesion o entro con otro usuario: se recarga para no mostrar datos ajenos
    if (current && (!stored || stored.user.id !== current.user.id)) {
      window.location.replace('/login');
    }
  }

  private readFromStorage(): StoredSession | null {
    if (!this.browser) {
      return null;
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as StoredSession;
      return parsed?.accessToken && parsed?.user ? parsed : null;
    } catch {
      return null;
    }
  }

  private writeToStorage(session: StoredSession): void {
    if (!this.browser) {
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // el almacenamiento puede estar bloqueado por el navegador
    }
  }
}
