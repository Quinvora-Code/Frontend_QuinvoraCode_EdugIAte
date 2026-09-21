import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Icon } from './icon';
import { Toast, ToastKind, ToastService } from '../../core/ui/toast.service';

const STYLES: Record<ToastKind, { wrapper: string; icon: string; name: string }> = {
  success: {
    wrapper: 'border-mint-600/20 bg-mint-100',
    icon: 'text-mint-600',
    name: 'check-circle',
  },
  error: {
    wrapper: 'border-blush-600/20 bg-blush-100',
    icon: 'text-blush-700',
    name: 'alert-circle',
  },
  warning: { wrapper: 'border-sun-400/30 bg-sun-100', icon: 'text-sun-700', name: 'alert-triangle' },
  info: { wrapper: 'border-navy-200 bg-navy-50', icon: 'text-navy-600', name: 'info' },
};

@Component({
  selector: 'app-toast-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div
      class="pointer-events-none fixed inset-x-0 top-4 z-[60] flex flex-col items-center gap-2 px-4
        sm:inset-x-auto sm:right-6 sm:items-end"
      aria-live="polite"
    >
      @for (toast of toasts(); track toast.id) {
        <div
          class="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border p-3.5
            shadow-lg shadow-navy-900/5"
          [class]="styleOf(toast).wrapper"
          role="status"
        >
          <span [class]="styleOf(toast).icon">
            <app-icon [name]="styleOf(toast).name" [size]="20" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold text-navy-900">{{ toast.title }}</p>
            @if (toast.detail) {
              <p class="mt-0.5 text-xs text-navy-600">{{ toast.detail }}</p>
            }
          </div>
          <button
            type="button"
            class="rounded-md p-1 text-navy-400 transition hover:bg-white/60 hover:text-navy-700"
            (click)="dismiss(toast.id)"
            aria-label="Cerrar notificacion"
          >
            <app-icon name="x" [size]="16" />
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastHost {
  private readonly service = inject(ToastService);

  protected readonly toasts = this.service.toasts;

  protected styleOf(toast: Toast) {
    return STYLES[toast.kind];
  }

  protected dismiss(id: number): void {
    this.service.dismiss(id);
  }
}
