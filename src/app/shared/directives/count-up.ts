import { Directive, ElementRef, OnDestroy, PLATFORM_ID, effect, inject, input } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { prefersReducedMotion } from '../../core/ui/motion';

@Directive({ selector: '[appCountUp]' })
export class CountUp implements OnDestroy {
  readonly appCountUp = input<number | null | undefined>();
  readonly decimals = input(0);
  readonly suffix = input('');
  readonly pad = input(0);
  readonly fallback = input('-');
  readonly duration = input(1100);

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private current = 0;
  private frame: number | null = null;

  constructor() {
    effect(() => {
      const target = this.appCountUp();
      if (target === null || target === undefined || Number.isNaN(target)) {
        this.stop();
        this.element.nativeElement.textContent = this.fallback();
        return;
      }
      if (!this.browser || prefersReducedMotion()) {
        this.render(target);
        this.current = target;
        return;
      }
      this.animate(this.current, target);
    });
  }

  ngOnDestroy(): void {
    this.stop();
  }

  private animate(from: number, to: number): void {
    this.stop();
    const start = performance.now();
    const duration = this.duration();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = from + (to - from) * eased;
      this.render(value);
      if (progress < 1) {
        this.frame = requestAnimationFrame(step);
      } else {
        this.current = to;
        this.render(to);
        this.frame = null;
      }
    };
    this.frame = requestAnimationFrame(step);
  }

  private render(value: number): void {
    const decimals = this.decimals();
    let text = value.toLocaleString('es-PE', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    if (this.pad() > 0 && decimals === 0) {
      text = String(Math.round(value)).padStart(this.pad(), '0');
    }
    this.element.nativeElement.textContent = `${text}${this.suffix()}`;
  }

  private stop(): void {
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame);
      this.frame = null;
    }
  }
}
