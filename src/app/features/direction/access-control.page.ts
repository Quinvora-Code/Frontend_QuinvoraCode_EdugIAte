import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { AdminService } from '../../core/api/admin.service';
import { AuthService } from '../../core/auth/auth.service';
import { errorMessageOf } from '../../core/http/error.interceptor';
import { ModulePermission, RoleAccessResponse, RoleCode } from '../../core/models/identity.models';
import { ToastService } from '../../core/ui/toast.service';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Spinner } from '../../shared/ui/spinner';

const CATEGORY_LABELS: Record<string, string> = {
  GENERAL: 'General',
  ALUMNO: 'Alumno',
  DOCENTE: 'Docente',
  ADMINISTRACION: 'Administracion',
  DIRECCION: 'Direccion',
};

interface CategoryGroup {
  category: string;
  label: string;
  modules: ModulePermission[];
}

@Component({
  selector: 'app-access-control-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Icon, Spinner],
  template: `
    <app-page-header
      title="Control de accesos"
      subtitle="Define que modulos puede usar cada rol y con que acciones"
    />

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando accesos" /></div>
    } @else {
      <div class="mb-5 inline-flex rounded-xl border border-navy-200 bg-surface p-1">
        @for (role of roles(); track role.role.code) {
          <button
            type="button"
            class="rounded-lg px-4 py-2 text-sm font-semibold transition"
            [class]="
              activeRole() === role.role.code
                ? 'bg-navy-800 text-white'
                : 'text-navy-500 hover:bg-navy-50'
            "
            (click)="selectRole(role.role.code)"
          >
            {{ role.role.name }}
          </button>
        }
      </div>

      <section class="card overflow-hidden">
        <header
          class="flex flex-wrap items-center justify-between gap-3 border-b border-navy-100 px-5 py-4"
        >
          <div>
            <h2 class="text-base font-semibold text-navy-900">
              Modulos habilitados para {{ currentRoleName() }}
            </h2>
            <p class="mt-0.5 text-xs text-navy-400">
              Los cambios se aplican de inmediato, sin necesidad de volver a iniciar sesion.
            </p>
          </div>
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl bg-navy-800 px-4 py-2 text-sm
              font-semibold text-white transition hover:bg-navy-900
              disabled:cursor-not-allowed disabled:opacity-60"
            [disabled]="saving()"
            (click)="save()"
          >
            @if (saving()) {
              <app-spinner [size]="16" />
            }
            Guardar cambios
          </button>
        </header>

        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>Modulo</th>
                <th class="w-24 text-center">Ver</th>
                <th class="w-24 text-center">Crear</th>
                <th class="w-24 text-center">Editar</th>
                <th class="w-24 text-center">Eliminar</th>
              </tr>
            </thead>
            <tbody>
              @for (group of groups(); track group.category) {
                <tr class="bg-navy-50/70">
                  <td colspan="5" class="text-xs font-semibold uppercase tracking-wide text-navy-400">
                    {{ group.label }}
                  </td>
                </tr>
                @for (module of group.modules; track module.code) {
                  <tr [class.opacity-50]="!module.configurable">
                    <td>
                      <p class="font-medium text-navy-800">{{ module.name }}</p>
                      @if (module.description) {
                        <p class="text-xs text-navy-400">{{ module.description }}</p>
                      }
                      @if (!module.configurable) {
                        <span class="chip mt-1 bg-navy-50 text-navy-400">
                          <app-icon name="lock" [size]="12" />
                          No configurable
                        </span>
                      }
                    </td>
                    @for (action of actions; track action) {
                      <td class="text-center">
                        <input
                          type="checkbox"
                          class="h-4 w-4 accent-navy-700 disabled:cursor-not-allowed"
                          [checked]="valueOf(module.code, action)"
                          [disabled]="!module.configurable"
                          (change)="toggle(module.code, action)"
                        />
                      </td>
                    }
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      </section>
    }
  `,
})
export class AccessControlPage implements OnInit {
  private readonly admin = inject(AdminService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  protected readonly actions = ['canView', 'canCreate', 'canUpdate', 'canDelete'] as const;

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly roles = signal<RoleAccessResponse[]>([]);
  protected readonly activeRole = signal<RoleCode>('DOCENTE');
  protected readonly groups = signal<CategoryGroup[]>([]);
  protected readonly draft = signal<Record<string, ModulePermission>>({});

  ngOnInit(): void {
    this.admin.configurableRoles().subscribe({
      next: (roles) => {
        this.roles.set(roles);
        if (roles.length) {
          this.selectRole(roles[0].role.code);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected selectRole(role: RoleCode): void {
    this.activeRole.set(role);
    const target = this.roles().find((item) => item.role.code === role);
    if (!target) {
      return;
    }

    const map: Record<string, ModulePermission> = {};
    for (const module of target.modules) {
      map[module.code] = { ...module };
    }
    this.draft.set(map);

    const grouped = new Map<string, CategoryGroup>();
    for (const module of target.modules) {
      const existing = grouped.get(module.category);
      if (existing) {
        existing.modules.push(module);
      } else {
        grouped.set(module.category, {
          category: module.category,
          label: CATEGORY_LABELS[module.category] ?? module.category,
          modules: [module],
        });
      }
    }
    this.groups.set([...grouped.values()]);
  }

  protected currentRoleName(): string {
    return this.roles().find((item) => item.role.code === this.activeRole())?.role.name ?? '';
  }

  protected valueOf(moduleCode: string, action: (typeof this.actions)[number]): boolean {
    return this.draft()[moduleCode]?.[action] ?? false;
  }

  protected toggle(moduleCode: string, action: (typeof this.actions)[number]): void {
    this.draft.update((current) => {
      const module = current[moduleCode];
      if (!module) {
        return current;
      }
      const next = { ...module, [action]: !module[action] };
      if (action === 'canView' && !next.canView) {
        next.canCreate = false;
        next.canUpdate = false;
        next.canDelete = false;
      }
      return { ...current, [moduleCode]: next };
    });
  }

  protected save(): void {
    if (this.saving()) {
      return;
    }
    const modules = Object.values(this.draft())
      .filter((module) => module.configurable)
      .map((module) => ({
        moduleCode: module.code,
        canView: module.canView,
        canCreate: module.canCreate,
        canUpdate: module.canUpdate,
        canDelete: module.canDelete,
      }));

    this.saving.set(true);
    this.admin.updateRoleAccess(this.activeRole(), modules).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.roles.update((items) =>
          items.map((item) => (item.role.code === updated.role.code ? updated : item)),
        );
        this.toast.success('Accesos actualizados');
        this.authService.me().subscribe({ error: () => undefined });
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.toast.error(errorMessageOf(error));
      },
    });
  }
}
