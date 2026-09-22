import { ChangeDetectionStrategy, Component, afterNextRender, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AlertsService } from './core/ui/alerts.service';
import { RippleService } from './core/ui/ripple.service';
import { ToastHost } from './shared/ui/toast-host';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, ToastHost],
  template: `
    <router-outlet />
    <app-toast-host />
  `,
})
export class App {
  private readonly ripple = inject(RippleService);
  private readonly alerts = inject(AlertsService);

  constructor() {
    afterNextRender(() => {
      this.ripple.attach();
      this.alerts.preload();
    });
  }
}
