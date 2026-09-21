import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-paginator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    @if (totalElements() > 0) {
      <div
        class="flex flex-wrap items-center justify-between gap-3 border-t border-navy-50 px-4 py-3"
      >
        <p class="text-xs text-navy-400">
          Mostrando {{ from() }}-{{ to() }} de {{ totalElements() }} registros
        </p>
        <div class="flex items-center gap-1">
          <button
            type="button"
            class="rounded-lg border border-navy-200 p-1.5 text-navy-600 transition
              hover:bg-navy-50 disabled:cursor-not-allowed disabled:opacity-40"
            [disabled]="first()"
            (click)="pageChange.emit(page() - 1)"
            aria-label="Pagina anterior"
          >
            <app-icon name="chevron-left" [size]="16" />
          </button>
          <span class="px-2 text-xs font-medium text-navy-600">
            {{ page() + 1 }} / {{ totalPages() || 1 }}
          </span>
          <button
            type="button"
            class="rounded-lg border border-navy-200 p-1.5 text-navy-600 transition
              hover:bg-navy-50 disabled:cursor-not-allowed disabled:opacity-40"
            [disabled]="last()"
            (click)="pageChange.emit(page() + 1)"
            aria-label="Pagina siguiente"
          >
            <app-icon name="chevron-right" [size]="16" />
          </button>
        </div>
      </div>
    }
  `,
})
export class Paginator {
  readonly page = input.required<number>();
  readonly size = input.required<number>();
  readonly totalElements = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly first = input.required<boolean>();
  readonly last = input.required<boolean>();

  readonly pageChange = output<number>();

  protected readonly from = computed(() => this.page() * this.size() + 1);
  protected readonly to = computed(() =>
    Math.min((this.page() + 1) * this.size(), this.totalElements()),
  );
}
