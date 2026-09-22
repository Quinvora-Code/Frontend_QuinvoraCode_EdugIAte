import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AccessService } from '../core/auth/access.service';
import { Icon } from '../shared/ui/icon';

@Component({
  selector: 'app-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, Icon],
  template: `
    <aside
      class="flex h-full w-72 flex-col border-r border-navy-100 bg-surface"
      aria-label="Navegacion principal"
    >
      <div class="flex items-center gap-3 px-6 py-6">
        <span
          class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-navy-800 font-display
            text-base font-bold text-sun-300 transition-transform duration-500 hover:rotate-[-8deg]
            hover:scale-105"
        >
          CX
        </span>
        <div class="min-w-0">
          <p class="truncate font-display text-lg font-bold leading-tight text-navy-900">
            I.E CMCR
          </p>
          <p class="truncate text-[11px] text-navy-400">Carlos Manuel Cox Rose</p>
        </div>
        <button
          type="button"
          class="btn-icon ml-auto lg:hidden"
          (click)="dismissed.emit()"
          aria-label="Cerrar menu"
        >
          <app-icon name="x" [size]="18" />
        </button>
      </div>

      <nav class="flex-1 overflow-y-auto px-3 pb-6">
        @for (group of menu(); track group.category) {
          @if (group.label) {
            <p
              class="mb-1 mt-5 px-3 text-[11px] font-semibold uppercase tracking-wider text-navy-300"
            >
              {{ group.label }}
            </p>
          }
          <ul class="space-y-0.5">
            @for (item of group.items; track item.code) {
              <li>
                <a
                  [routerLink]="item.frontendPath"
                  routerLinkActive="nav-link-active"
                  [routerLinkActiveOptions]="{ exact: false }"
                  class="nav-link"
                  (click)="navigated.emit()"
                >
                  <app-icon [name]="item.icon ?? 'info'" [size]="20" />
                  <span class="truncate">{{ item.name }}</span>
                </a>
              </li>
            }
          </ul>
        }
      </nav>
    </aside>
  `,
})
export class Sidebar {
  private readonly access = inject(AccessService);

  readonly open = input(false);
  readonly dismissed = output<void>();
  readonly navigated = output<void>();

  protected readonly menu = this.access.menu;
}
