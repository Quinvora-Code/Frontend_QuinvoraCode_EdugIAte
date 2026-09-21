import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type StatTone = 'sun' | 'blush' | 'steel' | 'lime' | 'lilac';

const TONES: Record<StatTone, { card: string; label: string; value: string; hint: string }> = {
  sun: {
    card: 'bg-sun-300',
    label: 'text-sun-900',
    value: 'text-sun-900',
    hint: 'text-sun-700',
  },
  blush: {
    card: 'bg-blush-200',
    label: 'text-blush-900',
    value: 'text-blush-700',
    hint: 'text-blush-600',
  },
  steel: {
    card: 'bg-steel-200',
    label: 'text-navy-800',
    value: 'text-navy-900',
    hint: 'text-steel-700',
  },
  lime: {
    card: 'bg-lime-200',
    label: 'text-lime-700',
    value: 'text-lime-700',
    hint: 'text-lime-700',
  },
  lilac: {
    card: 'bg-lilac-200',
    label: 'text-lilac-700',
    value: 'text-lilac-700',
    hint: 'text-lilac-700',
  },
};

@Component({
  selector: 'app-stat-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rounded-2xl px-5 py-5" [class]="tone().card">
      <p class="text-sm font-medium" [class]="tone().label">{{ label() }}</p>
      <p class="mt-2 text-4xl font-bold leading-none tracking-tight" [class]="tone().value">
        {{ value() }}
      </p>
      @if (hint()) {
        <p class="mt-2 text-xs font-medium" [class]="tone().hint">{{ hint() }}</p>
      }
    </div>
  `,
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly hint = input<string>('');
  readonly toneName = input<StatTone>('steel');

  protected readonly tone = computed(() => TONES[this.toneName()]);
}
