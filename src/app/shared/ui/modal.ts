import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { '(document:keydown.escape)': 'closed.emit()' },
  template: `
    <div class="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        class="absolute inset-0 bg-navy-950/40 backdrop-blur-[2px]"
        (click)="closed.emit()"
        aria-hidden="true"
      ></div>
      <div
        class="relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl
          bg-surface shadow-2xl sm:rounded-2xl"
        [class]="widthClass()"
        role="dialog"
        aria-modal="true"
      >
        <header class="flex items-start justify-between gap-4 border-b border-navy-100 px-5 py-4">
          <div>
            <h2 class="text-base font-semibold text-navy-900">{{ title() }}</h2>
            @if (subtitle()) {
              <p class="mt-0.5 text-xs text-navy-400">{{ subtitle() }}</p>
            }
          </div>
          <button
            type="button"
            class="rounded-lg p-1.5 text-navy-400 transition hover:bg-navy-50 hover:text-navy-700"
            (click)="closed.emit()"
            aria-label="Cerrar"
          >
            <app-icon name="x" [size]="18" />
          </button>
        </header>
        <div class="flex-1 overflow-y-auto px-5 py-4">
          <ng-content />
        </div>
        <footer class="flex flex-wrap justify-end gap-2 border-t border-navy-100 px-5 py-4">
          <ng-content select="[modalFooter]" />
        </footer>
      </div>
    </div>
  `,
})
export class Modal {
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly widthClass = input('sm:max-w-lg');

  readonly closed = output<void>();
}
