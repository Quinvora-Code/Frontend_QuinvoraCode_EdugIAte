import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NotificationsService } from '../core/api/notifications.service';
import { AssistantWidget } from '../shared/components/assistant/assistant-widget';
import { Header } from './header';
import { Sidebar } from './sidebar';

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, Header, Sidebar, AssistantWidget],
  template: `
    <div class="flex min-h-dvh bg-canvas">
      <div class="hidden lg:block">
        <div class="sticky top-0 h-dvh">
          <app-sidebar />
        </div>
      </div>

      @if (drawerOpen()) {
        <div class="fixed inset-0 z-40 lg:hidden">
          <div
            class="absolute inset-0 bg-pine-950/40"
            (click)="drawerOpen.set(false)"
            aria-hidden="true"
          ></div>
          <div class="relative h-full w-72 shadow-2xl">
            <app-sidebar (dismissed)="drawerOpen.set(false)" (navigated)="drawerOpen.set(false)" />
          </div>
        </div>
      }

      <div class="flex min-w-0 flex-1 flex-col">
        <app-header (menuToggled)="drawerOpen.set(true)" />
        <main class="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <router-outlet />
        </main>
      </div>

      <app-assistant-widget />
    </div>
  `,
})
export class Shell implements OnInit {
  private readonly notifications = inject(NotificationsService);

  protected readonly drawerOpen = signal(false);

  ngOnInit(): void {
    this.notifications.loadUnreadCount().subscribe({ error: () => undefined });
    this.notifications.loadLatest().subscribe({ error: () => undefined });
  }
}
