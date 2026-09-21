import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnnouncementResponse } from '../../core/models/announcement.models';
import { Icon } from '../../shared/ui/icon';

@Component({
  selector: 'app-announcements-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, RouterLink, DatePipe],
  template: `
    <section class="overflow-hidden rounded-2xl bg-navy-900 text-white">
      <header class="flex items-center justify-between px-5 py-4">
        <h2 class="text-base font-semibold">{{ title() }}</h2>
        <a
          [routerLink]="link()"
          class="rounded-lg p-1.5 text-navy-300 transition hover:bg-white/10 hover:text-white"
          aria-label="Ver todos los anuncios"
        >
          <app-icon name="arrow-right" [size]="16" />
        </a>
      </header>
      <div class="px-5 pb-5">
        @for (item of announcements(); track item.id) {
          <a
            [routerLink]="link()"
            class="flex items-start gap-3 border-t border-white/10 py-3.5 transition first:border-t-0
              hover:opacity-90"
          >
            <span class="mt-0.5 rounded-lg bg-white/10 p-1.5 text-navy-200">
              <app-icon [name]="iconFor(item)" [size]="16" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium">{{ item.title }}</span>
              <span class="mt-0.5 block text-xs text-navy-300">
                {{ item.publishedAt | date: 'd MMM, h:mm a' }}
              </span>
            </span>
            @if (!item.read) {
              <span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-sun-300"></span>
            }
          </a>
        } @empty {
          <p class="border-t border-white/10 py-8 text-center text-sm text-navy-300">
            No hay anuncios publicados
          </p>
        }
      </div>
    </section>
  `,
})
export class AnnouncementsPanel {
  readonly announcements = input.required<AnnouncementResponse[]>();
  readonly title = input('Mis Anuncios');
  readonly link = input('/alumno/anuncios');

  protected iconFor(item: AnnouncementResponse): string {
    if (item.pinned) {
      return 'star';
    }
    return item.priority === 'URGENT' || item.priority === 'HIGH' ? 'alert-circle' : 'megaphone';
  }
}
