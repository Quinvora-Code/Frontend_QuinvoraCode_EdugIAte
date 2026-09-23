import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Icon } from './icon';
import { Toast, ToastKind, ToastService } from '../../core/ui/toast.service';

const STYLES: Record<ToastKind, { wrapper: string; icon: string; bar: string; name: string }> = {
  success: {
    wrapper: 'border-mint-600/20 bg-white',
    icon: 'bg-mint-100 text-mint-600',
    bar: 'bg-mint-600',
    name: 'check-circle',
  },
  error: {
    wrapper: 'border-blush-600/20 bg-white',
    icon: 'bg-blush-100 text-blush-700',
    bar: 'bg-blush-600',
    name: 'alert-circle',
  },
  warning: {
    wrapper: 'border-sun-400/40 bg-white',
    icon: 'bg-sun-100 text-sun-700',
    bar: 'bg-sun-400',
    name: 'alert-triangle',
  },
  info: {
    wrapper: 'border-pine-200 bg-white',
    icon: 'bg-pine-50 text-pine-600',
    bar: 'bg-pine-500',
    name: 'info',
  },
};

@Component({
  selector: 'app-toast-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div
      class="pointer-events-none fixed inset-x-0 top-4 z-[70] flex flex-col items-center gap-2 px-4
        sm:inset-x-auto sm:right-6 sm:items-end"
      aria-live="polite"
    >
      @for (toast of toasts(); track toast.id) {
        <div
          animate.enter="toast-in"
          animate.leave="toast-out"
          class="pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden
            rounded-2xl border p-3.5 shadow-xl shadow-pine-900/10"
          [class]="styleOf(toast).wrapper"
          role="status"
        >
          <span class="grid h-8 w-8 shrink-0 place-items-center rounded-xl" [class]="styleOf(toast).icon">
            <app-icon [name]="styleOf(toast).name" [size]="18" />
          </span>
          <div class="min-w-0 flex-1 pt-0.5">
            <p class="text-sm font-semibold text-pine-900">{{ toast.title }}</p>
            @if (toast.detail) {
              <p class="mt-0.5 text-xs text-pine-500">{{ toast.detail }}</p>
            }
          </div>
          <button
            type="button"
            class="btn-icon"
            (click)="dismiss(toast.id)"
            aria-label="Cerrar notificacion"
          >
            <app-icon name="x" [size]="15" />
          </button>
          <span
            class="toast-progress absolute inset-x-0 bottom-0 h-0.5 opacity-60"
            [class]="styleOf(toast).bar"
            [style.animation-duration.ms]="toast.duration"
          ></span>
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
