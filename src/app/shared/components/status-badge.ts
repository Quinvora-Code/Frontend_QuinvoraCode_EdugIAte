import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'muted';

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-pine-50 text-pine-600',
  success: 'bg-mint-100 text-mint-600',
  warning: 'bg-sun-100 text-sun-700',
  danger: 'bg-blush-100 text-blush-700',
  info: 'bg-clay-100 text-clay-700',
  muted: 'bg-pine-50 text-pine-400',
};

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="chip" [class]="toneClass()">{{ label() }}</span>`,
})
export class StatusBadge {
  readonly label = input.required<string>();
  readonly tone = input<BadgeTone>('neutral');

  protected readonly toneClass = computed(() => TONES[this.tone()]);
}
