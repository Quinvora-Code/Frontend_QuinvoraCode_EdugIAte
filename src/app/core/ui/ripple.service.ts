import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { prefersReducedMotion } from './motion';

const RIPPLE_TARGETS = '.btn, .btn-icon, .tab, [data-ripple]';

@Injectable({ providedIn: 'root' })
export class RippleService {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private attached = false;

  attach(): void {
    if (!this.browser || this.attached) {
      return;
    }
    this.attached = true;
    this.document.addEventListener('pointerdown', (event) => this.spawn(event), { passive: true });
  }

  private spawn(event: PointerEvent): void {
    if (prefersReducedMotion() || !(event.target instanceof Element)) {
      return;
    }
    const target = event.target.closest<HTMLElement>(RIPPLE_TARGETS);
    if (!target || target.hasAttribute('disabled') || target.classList.contains('is-busy')) {
      return;
    }

    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2.2;
    const wave = this.document.createElement('span');
    wave.className = 'ripple-wave';
    wave.style.width = `${size}px`;
    wave.style.height = `${size}px`;
    wave.style.left = `${event.clientX - rect.left - size / 2}px`;
    wave.style.top = `${event.clientY - rect.top - size / 2}px`;
    target.appendChild(wave);
    wave.addEventListener('animationend', () => wave.remove(), { once: true });
  }
}
