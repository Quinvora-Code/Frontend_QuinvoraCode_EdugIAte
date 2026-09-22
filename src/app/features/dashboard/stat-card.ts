import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CountUp } from '../../shared/directives/count-up';
import { Icon } from '../../shared/ui/icon';

export type StatTone = 'sun' | 'blush' | 'steel' | 'lime' | 'lilac' | 'plain';

const TONES: Record<StatTone, { card: string; label: string; value: string; hint: string; icon: string }> = {
  sun: {
    card: 'bg-sun-300',
    label: 'text-sun-900',
    value: 'text-sun-900',
    hint: 'text-sun-700',
    icon: 'bg-white/45 text-sun-900',
  },
  blush: {
    card: 'bg-blush-200',
    label: 'text-blush-900',
    value: 'text-blush-700',
    hint: 'text-blush-600',
    icon: 'bg-white/50 text-blush-700',
  },
  steel: {
    card: 'bg-steel-200',
    label: 'text-navy-800',
    value: 'text-navy-900',
    hint: 'text-steel-700',
    icon: 'bg-white/50 text-navy-700',
  },
  lime: {
    card: 'bg-lime-200',
    label: 'text-lime-700',
    value: 'text-lime-700',
    hint: 'text-lime-700',
    icon: 'bg-white/50 text-lime-700',
  },
  lilac: {
    card: 'bg-lilac-200',
    label: 'text-lilac-700',
    value: 'text-lilac-700',
    hint: 'text-lilac-700',
    icon: 'bg-white/50 text-lilac-700',
  },
  plain: {
    card: 'bg-surface border border-navy-100',
    label: 'text-navy-500',
    value: 'text-navy-900',
    hint: 'text-navy-400',
    icon: 'bg-navy-50 text-navy-600',
  },
};

@Component({
  selector: 'app-stat-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CountUp, Icon],
  host: { class: 'block' },
  template: `
    <div class="stat-tile relative h-full overflow-hidden rounded-2xl px-5 py-5" [class]="tone().card">
      <div class="flex items-start justify-between gap-3">
        <p class="text-sm font-medium" [class]="tone().label">{{ label() }}</p>
        @if (icon()) {
          <span class="grid h-8 w-8 place-items-center rounded-xl" [class]="tone().icon">
            <app-icon [name]="icon()" [size]="16" />
          </span>
        }
      </div>
      <p class="mt-2 text-4xl font-bold leading-none tracking-tight" [class]="tone().value">
        <span
          [appCountUp]="value()"
          [decimals]="decimals()"
          [suffix]="suffix()"
          [pad]="pad()"
        ></span>
      </p>
      <div class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
        @if (delta() !== null && delta() !== undefined) {
          <span
            class="inline-flex items-center gap-0.5 rounded-full bg-white/60 px-1.5 py-0.5 text-[11px]
              font-semibold"
            [class]="deltaClass()"
          >
            <app-icon [name]="deltaIcon()" [size]="11" [strokeWidth]="2.4" />
            {{ deltaText() }}
          </span>
        }
        @if (hint()) {
          <p class="text-xs font-medium" [class]="tone().hint">{{ hint() }}</p>
        }
      </div>
    </div>
  `,
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input.required<number | null | undefined>();
  readonly decimals = input(0);
  readonly suffix = input('');
  readonly pad = input(0);
  readonly hint = input('');
  readonly icon = input('');
  readonly toneName = input<StatTone>('steel');
  readonly delta = input<number | null | undefined>(null);
  readonly deltaSuffix = input(' pts');
  readonly higherIsBetter = input(true);

  protected readonly tone = computed(() => TONES[this.toneName()]);

  protected readonly deltaIcon = computed(() => {
    const delta = this.delta() ?? 0;
    return delta > 0 ? 'arrow-up' : delta < 0 ? 'arrow-down' : 'minus';
  });

  protected readonly deltaText = computed(() => {
    const delta = this.delta() ?? 0;
    const sign = delta > 0 ? '+' : '';
    return `${sign}${delta.toLocaleString('es-PE', { maximumFractionDigits: 1 })}${this.deltaSuffix()}`;
  });

  protected readonly deltaClass = computed(() => {
    const delta = this.delta() ?? 0;
    if (delta === 0) {
      return 'text-navy-500';
    }
    const good = this.higherIsBetter() ? delta > 0 : delta < 0;
    return good ? 'text-mint-600' : 'text-blush-700';
  });
}
