import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { AuthSrc } from '../directives/auth-src';

@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AuthSrc],
  template: `
    @if (photoUrl()) {
      <img
        [appAuthSrc]="photoUrl()"
        [alt]="name()"
        class="rounded-full object-cover ring-2 ring-white"
        [style.width.px]="size()"
        [style.height.px]="size()"
      />
    } @else {
      <span
        class="inline-flex items-center justify-center rounded-full bg-navy-600 font-semibold
          uppercase text-white ring-2 ring-white"
        [style.width.px]="size()"
        [style.height.px]="size()"
        [style.font-size.px]="size() / 2.6"
        [attr.aria-label]="name()"
      >
        {{ initials() }}
      </span>
    }
  `,
})
export class Avatar {
  readonly name = input.required<string>();
  readonly photoUrl = input<string | null | undefined>();
  readonly size = input(40);

  protected readonly initials = computed(() =>
    this.name()
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join(''),
  );
}
