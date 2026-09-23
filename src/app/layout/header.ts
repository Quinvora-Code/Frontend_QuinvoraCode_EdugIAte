import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NotificationsService } from '../core/api/notifications.service';
import { AuthService } from '../core/auth/auth.service';
import { AlertsService } from '../core/ui/alerts.service';
import { SessionStore } from '../core/auth/session.store';
import { Avatar } from '../shared/ui/avatar';
import { Icon } from '../shared/ui/icon';

@Component({
  selector: 'app-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Avatar, Icon, RouterLink, DatePipe],
  host: { '(document:click)': 'closeMenus()' },
  template: `
    <header
      class="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-pine-100
        bg-surface/90 px-4 backdrop-blur sm:px-6"
    >
      <button
        type="button"
        class="rounded-lg p-2 text-pine-500 transition hover:bg-pine-50 lg:hidden"
        (click)="menuToggled.emit()"
        aria-label="Abrir menu"
      >
        <app-icon name="menu" [size]="20" />
      </button>

      <p class="hidden text-sm text-pine-400 sm:block">
        {{ today | date: 'EEEE, d \\'de\\' MMMM \\'de\\' y' }}
      </p>

      <div class="ml-auto flex items-center gap-1 sm:gap-2">
        <div class="relative">
          <button
            type="button"
            class="btn-icon relative p-2"
            [class.bell-ring]="unreadCount() > 0"
            (click)="toggleNotifications($event)"
            aria-label="Notificaciones"
          >
            <app-icon name="bell" [size]="20" />
            @if (unreadCount() > 0) {
              <span
                class="enter-pop absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full
                  bg-blush-600 px-1 text-[10px] font-bold text-white ring-2 ring-white"
              >
                {{ unreadCount() > 9 ? '9+' : unreadCount() }}
              </span>
            }
          </button>

          @if (notificationsOpen()) {
            <div
              animate.enter="dropdown-in"
              animate.leave="leave-fade"
              class="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-pine-100
                bg-surface shadow-xl shadow-pine-900/10"
              (click)="$event.stopPropagation()"
            >
              <div class="flex items-center justify-between border-b border-pine-50 px-4 py-3">
                <p class="text-sm font-semibold text-pine-900">Notificaciones</p>
                @if (unreadCount() > 0) {
                  <button
                    type="button"
                    class="text-xs font-medium text-pine-500 hover:text-pine-800"
                    (click)="markAllAsRead()"
                  >
                    Marcar todas
                  </button>
                }
              </div>
              <div class="max-h-80 overflow-y-auto">
                @for (item of notifications(); track item.id) {
                  <button
                    type="button"
                    class="flex w-full gap-3 border-b border-pine-50 px-4 py-3 text-left
                      transition last:border-b-0 hover:bg-pine-50"
                    (click)="openNotification(item.id)"
                  >
                    <span
                      class="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                      [class]="item.read ? 'bg-pine-200' : 'bg-blush-600'"
                    ></span>
                    <span class="min-w-0">
                      <span class="block truncate text-sm font-medium text-pine-800">
                        {{ item.title }}
                      </span>
                      @if (item.message) {
                        <span class="mt-0.5 block text-xs text-pine-400">{{ item.message }}</span>
                      }
                      <span class="mt-1 block text-[11px] text-pine-300">
                        {{ item.createdAt | date: 'short' }}
                      </span>
                    </span>
                  </button>
                } @empty {
                  <p class="px-4 py-8 text-center text-sm text-pine-300">Sin notificaciones</p>
                }
              </div>
            </div>
          }
        </div>

        <div class="relative">
          <button
            type="button"
            class="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-pine-50"
            (click)="toggleProfile($event)"
          >
            <app-avatar [name]="user()?.fullName ?? ''" [photoUrl]="user()?.photoUrl" [size]="36" />
            <span class="hidden text-left sm:block">
              <span class="block text-sm font-semibold leading-tight text-pine-900">
                {{ user()?.fullName }}
              </span>
              <span class="block text-xs text-pine-400">{{ user()?.roleName }}</span>
            </span>
            <span class="transition-transform duration-300" [class.rotate-180]="profileOpen()">
              <app-icon name="chevron-down" [size]="16" />
            </span>
          </button>

          @if (profileOpen()) {
            <div
              animate.enter="dropdown-in"
              animate.leave="leave-fade"
              class="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-pine-100
                bg-surface shadow-xl shadow-pine-900/10"
              (click)="$event.stopPropagation()"
            >
              <div class="border-b border-pine-50 px-4 py-3">
                <p class="truncate text-sm font-semibold text-pine-900">{{ user()?.fullName }}</p>
                <p class="truncate text-xs text-pine-400">{{ user()?.username }}</p>
              </div>
              <a
                routerLink="/perfil"
                class="flex items-center gap-2.5 px-4 py-2.5 text-sm text-pine-600
                  transition hover:bg-pine-50"
                (click)="closeMenus()"
              >
                <app-icon name="user" [size]="18" />
                Mi perfil
              </a>
              <a
                routerLink="/cambiar-password"
                class="flex items-center gap-2.5 px-4 py-2.5 text-sm text-pine-600
                  transition hover:bg-pine-50"
                (click)="closeMenus()"
              >
                <app-icon name="lock" [size]="18" />
                Cambiar contrasenia
              </a>
              <button
                type="button"
                class="flex w-full items-center gap-2.5 border-t border-pine-50 px-4 py-2.5
                  text-sm font-medium text-blush-700 transition hover:bg-blush-100"
                (click)="logout()"
              >
                <app-icon name="logout" [size]="18" />
                Cerrar sesion
              </button>
            </div>
          }
        </div>
      </div>
    </header>
  `,
})
export class Header {
  private readonly session = inject(SessionStore);
  private readonly authService = inject(AuthService);
  private readonly notificationsService = inject(NotificationsService);
  private readonly router = inject(Router);
  private readonly alerts = inject(AlertsService);

  readonly menuToggled = output<void>();

  protected readonly today = new Date();
  protected readonly user = this.session.user;
  protected readonly unreadCount = this.notificationsService.unreadCount;
  protected readonly notifications = this.notificationsService.latestNotifications;

  protected readonly notificationsOpen = signal(false);
  protected readonly profileOpen = signal(false);

  protected toggleNotifications(event: Event): void {
    event.stopPropagation();
    this.profileOpen.set(false);
    this.notificationsOpen.update((open) => !open);
    if (this.notificationsOpen()) {
      this.notificationsService.loadLatest().subscribe({ error: () => undefined });
    }
  }

  protected toggleProfile(event: Event): void {
    event.stopPropagation();
    this.notificationsOpen.set(false);
    this.profileOpen.update((open) => !open);
  }

  protected closeMenus(): void {
    this.notificationsOpen.set(false);
    this.profileOpen.set(false);
  }

  protected markAllAsRead(): void {
    this.notificationsService.markAllAsRead().subscribe({ error: () => undefined });
  }

  protected openNotification(notificationId: number): void {
    this.notificationsService.markAsRead(notificationId).subscribe({ error: () => undefined });
    this.closeMenus();
    void this.router.navigate(['/notificaciones']);
  }

  protected async logout(): Promise<void> {
    this.closeMenus();
    const confirmed = await this.alerts.confirm({
      title: 'Cerrar sesion',
      text: 'Tendras que volver a ingresar tu usuario y contrasenia.',
      confirmText: 'Si, salir',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    this.notificationsService.reset();
    this.authService.logout();
  }
}
