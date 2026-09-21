import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { NotificationsService } from '../../core/api/notifications.service';
import { NotificationResponse, NotificationType } from '../../core/models/announcement.models';
import { PageResponse, emptyPage } from '../../core/models/api.models';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Paginator } from '../../shared/ui/paginator';
import { Spinner } from '../../shared/ui/spinner';

const ICONS: Record<NotificationType, string> = {
  ANNOUNCEMENT: 'megaphone',
  ASSIGNMENT_PUBLISHED: 'folder',
  ASSIGNMENT_DUE_SOON: 'clock',
  SUBMISSION_RECEIVED: 'inbox',
  SUBMISSION_GRADED: 'check-circle',
  ATTENDANCE_PENDING: 'user-check',
  ACCOUNT: 'user',
};

@Component({
  selector: 'app-notifications-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Paginator, Icon, Spinner, EmptyState, DatePipe],
  template: `
    <app-page-header title="Notificaciones" subtitle="Avisos generados por el sistema">
      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-xl border border-navy-200 px-3.5 py-2 text-sm
          font-semibold text-navy-600 transition hover:bg-navy-50"
        (click)="markAll()"
      >
        <app-icon name="check-circle" [size]="16" />
        Marcar todas como leidas
      </button>
    </app-page-header>

    <section class="card overflow-hidden">
      @if (loading()) {
        <div class="flex justify-center py-16"><app-spinner label="Cargando" /></div>
      } @else if (page().content.length) {
        <ul>
          @for (item of page().content; track item.id) {
            <li
              class="flex items-start gap-3 border-b border-navy-50 px-5 py-4 last:border-b-0"
              [class.bg-navy-50]="!item.read"
            >
              <span class="mt-0.5 rounded-lg bg-navy-100 p-2 text-navy-600">
                <app-icon [name]="iconOf(item)" [size]="16" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold text-navy-800">{{ item.title }}</p>
                @if (item.message) {
                  <p class="mt-0.5 text-sm text-navy-500">{{ item.message }}</p>
                }
                <p class="mt-1 text-xs text-navy-300">{{ item.createdAt | date: 'medium' }}</p>
              </div>
              @if (!item.read) {
                <button
                  type="button"
                  class="shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium text-navy-500
                    transition hover:bg-white hover:text-navy-800"
                  (click)="markOne(item.id)"
                >
                  Marcar leida
                </button>
              }
            </li>
          }
        </ul>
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
        <app-empty-state
          icon="bell"
          title="Sin notificaciones"
          description="Cuando recibas avisos apareceran aqui."
        />
      }
    </section>
  `,
})
export class NotificationsPage implements OnInit {
  private readonly service = inject(NotificationsService);

  protected readonly loading = signal(true);
  protected readonly page = signal<PageResponse<NotificationResponse>>(emptyPage());

  ngOnInit(): void {
    this.load(0);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.service.list(page).subscribe({
      next: (response) => {
        this.page.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected markOne(notificationId: number): void {
    this.service.markAsRead(notificationId).subscribe({
      next: () =>
        this.page.update((current) => ({
          ...current,
          content: current.content.map((item) =>
            item.id === notificationId ? { ...item, read: true } : item,
          ),
        })),
    });
  }

  protected markAll(): void {
    this.service.markAllAsRead().subscribe({
      next: () =>
        this.page.update((current) => ({
          ...current,
          content: current.content.map((item) => ({ ...item, read: true })),
        })),
    });
  }

  protected iconOf(item: NotificationResponse): string {
    return ICONS[item.type] ?? 'info';
  }
}
