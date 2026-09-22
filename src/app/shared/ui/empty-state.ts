import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="enter-fade flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <span class="float-soft rounded-2xl bg-navy-50 p-3 text-navy-300">
        <app-icon [name]="icon()" [size]="28" />
      </span>
      <div>
        <p class="text-sm font-semibold text-navy-700">{{ title() }}</p>
        @if (description()) {
          <p class="mt-1 max-w-sm text-sm text-navy-400">{{ description() }}</p>
        }
      </div>
      <ng-content />
    </div>
  `,
})
export class EmptyState {
  readonly icon = input('inbox');
  readonly title = input.required<string>();
  readonly description = input<string>('');
}
