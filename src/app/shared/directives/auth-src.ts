import { HttpClient } from '@angular/common/http';
import { DestroyRef, Directive, ElementRef, effect, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { environment } from '../../../environments/environment';

const cache = new Map<string, string>();

@Directive({ selector: 'img[appAuthSrc]' })
export class AuthSrc {
  readonly appAuthSrc = input<string | null | undefined>();

  private readonly http = inject(HttpClient);
  private readonly element = inject<ElementRef<HTMLImageElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => {
      const path = this.appAuthSrc();
      if (!path) {
        this.element.nativeElement.removeAttribute('src');
        return;
      }

      const url = path.startsWith('http') ? path : `${environment.apiUrl}${path}`;
      const cached = cache.get(url);
      if (cached) {
        this.element.nativeElement.src = cached;
        return;
      }

      this.http
        .get(url, { responseType: 'blob' })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (blob) => {
            const objectUrl = URL.createObjectURL(blob);
            cache.set(url, objectUrl);
            this.element.nativeElement.src = objectUrl;
          },
          error: () => this.element.nativeElement.removeAttribute('src'),
        });
    });
  }
}
