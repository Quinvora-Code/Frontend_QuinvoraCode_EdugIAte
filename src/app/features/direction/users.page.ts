import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/api/admin.service';
import { errorMessageOf } from '../../core/http/error.interceptor';
import {
  ResetPasswordRequest,
  RoleCode,
  UserResponse,
  UserStatus,
  UserUpdateRequest,
} from '../../core/models/identity.models';
import { PageResponse, emptyPage } from '../../core/models/api.models';
import { ToastService } from '../../core/ui/toast.service';
import { StatusBadge } from '../../shared/components/status-badge';
import { USER_STATUS } from '../../shared/labels';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Modal } from '../../shared/ui/modal';
import { PageHeader } from '../../shared/ui/page-header';
import { Paginator } from '../../shared/ui/paginator';
import { Spinner } from '../../shared/ui/spinner';

const ROLES: RoleCode[] = ['DIRECTOR', 'SECRETARIA', 'DOCENTE', 'ESTUDIANTE'];

const ROLE_LABELS: Record<RoleCode, string> = {
  DIRECTOR: 'Director',
  SECRETARIA: 'Secretaria',
  DOCENTE: 'Docente',
  ESTUDIANTE: 'Estudiante',
};

@Component({
  selector: 'app-users-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Paginator, StatusBadge, Modal, Icon, Spinner, EmptyState, FormsModule, DatePipe],
  template: `
    <app-page-header
      title="Usuarios y credenciales"
      subtitle="Accesos, roles y restablecimiento de contrasenias"
    >
      <input
        type="search"
        class="field-control w-auto min-w-56"
        placeholder="Buscar usuario o persona"
        [(ngModel)]="search"
        (ngModelChange)="load(0)"
      />
      <select class="field-control w-auto min-w-40" [(ngModel)]="roleFilter" (ngModelChange)="load(0)">
        <option [ngValue]="null">Todos los roles</option>
        @for (role of roles; track role) {
          <option [ngValue]="role">{{ roleLabel(role) }}</option>
        }
      </select>
      <select class="field-control w-auto min-w-40" [(ngModel)]="statusFilter" (ngModelChange)="load(0)">
        <option [ngValue]="null">Todos los estados</option>
        <option value="ACTIVE">Activos</option>
        <option value="INACTIVE">Inactivos</option>
        <option value="LOCKED">Bloqueados</option>
      </select>
    </app-page-header>

    <section class="card overflow-hidden">
      @if (loading()) {
        <div class="flex justify-center py-16"><app-spinner label="Cargando usuarios" /></div>
      } @else if (page().content.length) {
        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Persona</th>
                <th>Rol</th>
                <th>Ultimo ingreso</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (user of page().content; track user.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-800">{{ user.username }}</p>
                    @if (user.email) {
                      <p class="text-xs text-navy-400">{{ user.email }}</p>
                    }
                  </td>
                  <td class="whitespace-nowrap text-sm">{{ user.person.listingName }}</td>
                  <td class="text-sm">{{ user.roleName }}</td>
                  <td class="whitespace-nowrap text-sm">
                    {{ user.lastLoginAt ? (user.lastLoginAt | date: 'd MMM, h:mm a') : 'Nunca' }}
                  </td>
                  <td>
                    <div class="flex flex-wrap items-center gap-1.5">
                      <app-status-badge [label]="statusOf(user).label" [tone]="statusOf(user).tone" />
                      @if (user.mustChangePassword) {
                        <span class="chip bg-sun-100 text-sun-700">Debe cambiar clave</span>
                      }
                    </div>
                  </td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button
                        type="button"
                        class="rounded-lg p-1.5 text-navy-500 transition hover:bg-navy-50"
                        (click)="openEdit(user)"
                        aria-label="Editar"
                      >
                        <app-icon name="pencil" [size]="16" />
                      </button>
                      <button
                        type="button"
                        class="rounded-lg p-1.5 text-navy-500 transition hover:bg-navy-50"
                        (click)="openReset(user)"
                        aria-label="Restablecer contrasenia"
                      >
                        <app-icon name="key" [size]="16" />
                      </button>
                      @if (user.locked) {
                        <button
                          type="button"
                          class="rounded-lg p-1.5 text-mint-600 transition hover:bg-mint-100"
                          (click)="unlock(user)"
                          aria-label="Desbloquear"
                        >
                          <app-icon name="lock" [size]="16" />
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-paginator
          [page]="page().page"
          [size]="page().size"
          [totalElements]="page().totalElements"
          [totalPages]="page().totalPages"
          [first]="page().first"
          [last]="page().last"
          (pageChange)="load($event)"
        />
      } @else {
        <app-empty-state icon="key" title="Sin usuarios" description="No hay usuarios para este filtro." />
      }
    </section>

    @if (editing(); as target) {
      <app-modal title="Editar credencial" [subtitle]="target.person.fullName" (closed)="editing.set(null)">
        <div class="space-y-4">
          <div>
            <label class="field-label" for="username">Usuario</label>
            <input id="username" type="text" class="field-control" [(ngModel)]="draft.username" />
          </div>
          <div>
            <label class="field-label" for="email">Correo</label>
            <input id="email" type="email" class="field-control" [(ngModel)]="draft.email" />
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="field-label" for="role">Rol</label>
              <select id="role" class="field-control" [(ngModel)]="draft.role">
                @for (role of roles; track role) {
                  <option [ngValue]="role">{{ roleLabel(role) }}</option>
                }
              </select>
            </div>
            <div>
              <label class="field-label" for="status">Estado</label>
              <select id="status" class="field-control" [(ngModel)]="draft.status">
                <option value="ACTIVE">Activo</option>
                <option value="INACTIVE">Inactivo</option>
                <option value="LOCKED">Bloqueado</option>
              </select>
            </div>
          </div>
        </div>
        <div modalFooter class="flex gap-2">
          <button
            type="button"
            class="rounded-xl border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-600
              transition hover:bg-navy-50"
            (click)="editing.set(null)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="rounded-xl bg-navy-800 px-4 py-2 text-sm font-semibold text-white transition
              hover:bg-navy-900"
            (click)="saveEdit()"
          >
            Guardar
          </button>
        </div>
      </app-modal>
    }

    @if (resetting(); as target) {
      <app-modal
        title="Restablecer contrasenia"
        [subtitle]="target.username"
        (closed)="resetting.set(null)"
      >
        <div class="space-y-4">
          <div>
            <label class="field-label" for="newPassword">Nueva contrasenia</label>
            <input
              id="newPassword"
              type="text"
              class="field-control"
              placeholder="Dejar vacio para usar la clave por defecto"
              [(ngModel)]="resetDraft.newPassword"
            />
          </div>
          <label class="flex items-center gap-3 text-sm font-medium text-navy-700">
            <input
              type="checkbox"
              class="h-4 w-4 accent-navy-700"
              [(ngModel)]="resetDraft.forceChangeOnNextLogin"
            />
            Obligar a cambiarla en el proximo ingreso
          </label>
          <p class="rounded-xl bg-navy-50 px-4 py-3 text-xs text-navy-500">
            Al restablecer se cierran todas las sesiones activas del usuario.
          </p>
        </div>
        <div modalFooter class="flex gap-2">
          <button
            type="button"
            class="rounded-xl border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-600
              transition hover:bg-navy-50"
            (click)="resetting.set(null)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="rounded-xl bg-navy-800 px-4 py-2 text-sm font-semibold text-white transition
              hover:bg-navy-900"
            (click)="resetPassword()"
          >
            Restablecer
          </button>
        </div>
      </app-modal>
    }
  `,
})
export class UsersPage implements OnInit {
  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastService);

  protected readonly roles = ROLES;
  protected readonly loading = signal(true);
  protected readonly page = signal<PageResponse<UserResponse>>(emptyPage());
  protected readonly editing = signal<UserResponse | null>(null);
  protected readonly resetting = signal<UserResponse | null>(null);

  protected search = '';
  protected roleFilter: RoleCode | null = null;
  protected statusFilter: UserStatus | null = null;

  protected draft: UserUpdateRequest = {
    username: '',
    email: '',
    role: 'DOCENTE',
    status: 'ACTIVE',
  };

  protected resetDraft: ResetPasswordRequest = {
    newPassword: '',
    forceChangeOnNextLogin: true,
  };

  ngOnInit(): void {
    this.load(0);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.admin
      .users(page, 15, this.search || undefined, this.roleFilter ?? undefined, this.statusFilter ?? undefined)
      .subscribe({
        next: (response) => {
          this.page.set(response);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected openEdit(user: UserResponse): void {
    this.editing.set(user);
    this.draft = {
      username: user.username,
      email: user.email ?? '',
      role: user.role,
      status: user.status,
    };
  }

  protected saveEdit(): void {
    const target = this.editing();
    if (!target) {
      return;
    }
    this.admin.updateUser(target.id, { ...this.draft, email: this.draft.email || null }).subscribe({
      next: () => {
        this.editing.set(null);
        this.toast.success('Credencial actualizada');
        this.load(this.page().page);
      },
      error: (error: unknown) => this.toast.error(errorMessageOf(error)),
    });
  }

  protected openReset(user: UserResponse): void {
    this.resetting.set(user);
    this.resetDraft = { newPassword: '', forceChangeOnNextLogin: true };
  }

  protected resetPassword(): void {
    const target = this.resetting();
    if (!target) {
      return;
    }
    this.admin
      .resetPassword(target.id, {
        newPassword: this.resetDraft.newPassword || null,
        forceChangeOnNextLogin: this.resetDraft.forceChangeOnNextLogin,
      })
      .subscribe({
        next: (response) => {
          this.resetting.set(null);
          this.toast.success(
            'Contrasenia restablecida',
            `Clave temporal: ${response.temporaryPassword}`,
          );
          this.load(this.page().page);
        },
        error: (error: unknown) => this.toast.error(errorMessageOf(error)),
      });
  }

  protected unlock(user: UserResponse): void {
    this.admin.unlockUser(user.id).subscribe({
      next: () => {
        this.toast.success('Usuario desbloqueado');
        this.load(this.page().page);
      },
    });
  }

  protected statusOf(user: UserResponse) {
    return USER_STATUS[user.status];
  }

  protected roleLabel(role: RoleCode): string {
    return ROLE_LABELS[role];
  }
}
