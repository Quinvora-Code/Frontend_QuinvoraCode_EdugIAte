import { Injectable, computed, inject } from '@angular/core';
import { SessionStore } from './session.store';
import { ModuleCategory, ModulePermission, RoleCode } from '../models/identity.models';

export interface MenuGroup {
  category: ModuleCategory;
  label: string | null;
  items: ModulePermission[];
}

const CATEGORY_LABELS: Record<ModuleCategory, string | null> = {
  GENERAL: null,
  ALUMNO: 'Alumno',
  DOCENTE: 'Docente',
  ADMINISTRACION: 'Administracion',
  DIRECCION: 'Direccion',
};

const CATEGORY_ORDER: ModuleCategory[] = [
  'GENERAL',
  'ALUMNO',
  'DOCENTE',
  'ADMINISTRACION',
  'DIRECCION',
];

@Injectable({ providedIn: 'root' })
export class AccessService {
  private readonly session = inject(SessionStore);

  readonly menu = computed<MenuGroup[]>(() => {
    const modules = (this.session.user()?.modules ?? []).filter(
      (module) => module.canView && !!module.frontendPath,
    );

    return CATEGORY_ORDER.map((category) => ({
      category,
      label: CATEGORY_LABELS[category],
      items: modules
        .filter((module) => module.category === category)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    })).filter((group) => group.items.length > 0);
  });

  canView(moduleCode: string): boolean {
    return this.permission(moduleCode)?.canView ?? false;
  }

  canCreate(moduleCode: string): boolean {
    const permission = this.permission(moduleCode);
    return !!permission?.canView && !!permission?.canCreate;
  }

  canUpdate(moduleCode: string): boolean {
    const permission = this.permission(moduleCode);
    return !!permission?.canView && !!permission?.canUpdate;
  }

  canDelete(moduleCode: string): boolean {
    const permission = this.permission(moduleCode);
    return !!permission?.canView && !!permission?.canDelete;
  }

  canViewAny(...moduleCodes: string[]): boolean {
    return moduleCodes.some((code) => this.canView(code));
  }

  hasRole(...roles: RoleCode[]): boolean {
    const role = this.session.role();
    return role !== null && roles.includes(role);
  }

  landingPath(): string {
    const first = this.menu()[0]?.items[0]?.frontendPath;
    return first ?? '/dashboard';
  }

  private permission(moduleCode: string): ModulePermission | undefined {
    return this.session.permissions().get(moduleCode);
  }
}
