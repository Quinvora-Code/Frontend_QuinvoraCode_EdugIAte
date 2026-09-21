import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { AnnouncementsService } from '../../core/api/announcements.service';
import { AnnouncementResponse } from '../../core/models/announcement.models';
import { PageResponse, emptyPage } from '../../core/models/api.models';
import { StatusBadge } from '../../shared/components/status-badge';
import { ANNOUNCEMENT_PRIORITY } from '../../shared/labels';
import { AuthSrc } from '../../shared/directives/auth-src';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Paginator } from '../../shared/ui/paginator';
import { Spinner } from '../../shared/ui/spinner';

@Component({
  selector: 'app-announcements-feed-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Paginator, StatusBadge, Icon, Spinner, EmptyState, AuthSrc, DatePipe],
  template: `
    <app-page-header title="Anuncios" subtitle="Comunicados de tus docentes y de la institucion" />

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando anuncios" /></div>
    } @else if (page().content.length) {
      <div class="space-y-4">
        @for (item of page().content; track item.id) {
          <article class="card overflow-hidden" [class.ring-2]="item.pinned" [class.ring-sun-300]="item.pinned">
            @if (item.image) {
              <img
                [appAuthSrc]="item.image.downloadUrl"
                [alt]="item.title"
                class="h-52 w-full object-cover"
              />
            }
            <div class="card-pad">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    @if (item.pinned) {
                      <span class="chip bg-sun-100 text-sun-700">
                        <app-icon name="star" [size]="13" />
                        Destacado
                      </span>
                    }
                    @if (item.priority !== 'NORMAL') {
                      <app-status-badge
                        [label]="priorityOf(item).label"
                        [tone]="priorityOf(item).tone"
                      />
                    }
                    @if (!item.read) {
                      <span class="chip bg-navy-800 text-white">Nuevo</span>
                    }
                  </div>
                  <h2 class="mt-2 text-lg font-semibold text-navy-900">{{ item.title }}</h2>
                  <p class="mt-1 text-xs text-navy-400">
                    {{ item.authorName }} · {{ item.publishedAt | date: 'd MMM y, h:mm a' }}
                  </p>
                </div>
              </div>
              <p class="mt-3 whitespace-pre-line text-sm leading-relaxed text-navy-600">
                {{ item.content }}
              </p>
              @if (!item.read) {
                <button
                  type="button"
                  class="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-navy-500
                    transition hover:text-navy-800"
                  (click)="markAsRead(item)"
                >
                  <app-icon name="check-circle" [size]="15" />
                  Marcar como leido
                </button>
              }
            </div>
          </article>
        }
      </div>

      <div class="card mt-4">
        <app-paginator
          [page]="page().page"
          [size]="page().size"
          [totalElements]="page().totalElements"
          [totalPages]="page().totalPages"
          [first]="page().first"
          [last]="page().last"
          (pageChange)="load($event)"
        />
      </div>
    } @else {
      <div class="card">
        <app-empty-state
          icon="megaphone"
          title="Sin anuncios"
          description="Cuando publiquen un comunicado lo veras aqui."
        />
      </div>
    }
  `,
})
export class AnnouncementsFeedPage implements OnInit {
  private readonly service = inject(AnnouncementsService);

  protected readonly loading = signal(true);
  protected readonly page = signal<PageResponse<AnnouncementResponse>>(emptyPage());

  ngOnInit(): void {
    this.load(0);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.service.feed(page, 10).subscribe({
      next: (response) => {
        this.page.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected markAsRead(item: AnnouncementResponse): void {
    this.service.markAsRead(item.id).subscribe({
      next: () =>
        this.page.update((current) => ({
          ...current,
          content: current.content.map((entry) =>
            entry.id === item.id ? { ...entry, read: true } : entry,
          ),
        })),
    });
  }

  protected priorityOf(item: AnnouncementResponse) {
    return ANNOUNCEMENT_PRIORITY[item.priority];
  }
}
