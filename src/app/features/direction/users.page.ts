import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/api/admin.service';
import {
  ResetPasswordRequest,
  RoleCode,
  UserResponse,
  UserStatus,
  UserUpdateRequest,
} from '../../core/models/identity.models';
import { PageResponse, emptyPage } from '../../core/models/api.models';
import { AlertsService } from '../../core/ui/alerts.service';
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
                    <p class="font-medium text-pine-800">{{ user.username }}</p>
                    @if (user.email) {
                      <p class="text-xs text-pine-400">{{ user.email }}</p>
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
                        class="btn-icon"
                        (click)="openEdit(user)"
                        aria-label="Editar"
                      >
                        <app-icon name="pencil" [size]="16" />
                      </button>
                      <button
                        type="button"
                        class="btn-icon"
                        (click)="openReset(user)"
                        aria-label="Restablecer contrasenia"
                      >
                        <app-icon name="key" [size]="16" />
                      </button>
                      @if (user.locked) {
                        <button
                          type="button"
                          class="btn-icon btn-icon-success"
                          [disabled]="acting()"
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
            class="btn btn-secondary"
            (click)="editing.set(null)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-primary"
            [class.is-busy]="saving()"
            [disabled]="saving()"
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
          <label class="flex items-center gap-3 text-sm font-medium text-pine-700">
            <input
              type="checkbox"
              class="h-4 w-4 accent-pine-700"
              [(ngModel)]="resetDraft.forceChangeOnNextLogin"
            />
            Obligar a cambiarla en el proximo ingreso
          </label>
          <p class="rounded-xl bg-pine-50 px-4 py-3 text-xs text-pine-500">
            Al restablecer se cierran todas las sesiones activas del usuario.
          </p>
        </div>
        <div modalFooter class="flex gap-2">
          <button
            type="button"
            class="btn btn-secondary"
            (click)="resetting.set(null)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-primary"
            [class.is-busy]="saving()"
            [disabled]="saving()"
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
  private readonly alerts = inject(AlertsService);

  protected readonly roles = ROLES;
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly acting = signal(false);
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

  protected async saveEdit(): Promise<void> {
    const target = this.editing();
    if (!target) {
      return;
    }
    const payload = { ...this.draft, username: this.draft.username.trim(), email: this.draft.email || null };
    if (!payload.username) {
      await this.alerts.warning('Usuario requerido', 'El nombre de usuario no puede quedar vacio.');
      return;
    }
    const roleChanged = payload.role !== target.role;
    const result = await this.alerts.run({
      title: 'Guardar credencial',
      text: roleChanged
        ? `${target.username} pasara a tener el rol ${this.roleLabel(payload.role)} y sus permisos cambiaran.`
        : `Se actualizara la credencial de ${target.username}.`,
      confirmText: 'Si, guardar',
      tone: roleChanged ? 'warning' : 'primary',
      action: () => this.admin.updateUser(target.id, payload),
      successTitle: 'Credencial actualizada',
      busy: this.saving,
    });
    if (result) {
      this.editing.set(null);
      this.load(this.page().page);
    }
  }

  protected openReset(user: UserResponse): void {
    this.resetting.set(user);
    this.resetDraft = { newPassword: '', forceChangeOnNextLogin: true };
  }

  protected async resetPassword(): Promise<void> {
    const target = this.resetting();
    if (!target) {
      return;
    }
    const newPassword = this.resetDraft.newPassword || null;
    if (newPassword && newPassword.length < 8) {
      await this.alerts.warning('Contrasena muy corta', 'Usa al menos 8 caracteres o deja el campo vacio para generar una.');
      return;
    }
    const response = await this.alerts.run({
      title: 'Restablecer contrasena',
      text: `La contrasena actual de ${target.username} dejara de funcionar.`,
      confirmText: 'Si, restablecer',
      tone: 'danger',
      action: () =>
        this.admin.resetPassword(target.id, {
          newPassword,
          forceChangeOnNextLogin: this.resetDraft.forceChangeOnNextLogin,
        }),
      successTitle: 'Contrasena restablecida',
      successText: (value) => `Clave temporal de ${target.username}: ${value.temporaryPassword}`,
      persistentSuccess: true,
      busy: this.saving,
    });
    if (response) {
      this.resetting.set(null);
      this.load(this.page().page);
    }
  }

  protected async unlock(user: UserResponse): Promise<void> {
    const result = await this.alerts.run({
      title: 'Desbloquear usuario',
      text: `${user.username} podra volver a iniciar sesion y se reiniciaran sus intentos fallidos.`,
      confirmText: 'Si, desbloquear',
      tone: 'success',
      action: () => this.admin.unlockUser(user.id),
      successTitle: 'Usuario desbloqueado',
      busy: this.acting,
    });
    if (result) {
      this.load(this.page().page);
    }
  }

  protected statusOf(user: UserResponse) {
    return USER_STATUS[user.status];
  }

  protected roleLabel(role: RoleCode): string {
    return ROLE_LABELS[role];
  }
}
