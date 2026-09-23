import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AccessService } from '../../core/auth/access.service';
import { Icon } from '../../shared/ui/icon';

@Component({
  selector: 'app-not-authorized-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <span class="rounded-2xl bg-blush-100 p-4 text-blush-700">
        <app-icon name="shield" [size]="32" />
      </span>
      <div>
        <h1 class="text-xl font-semibold text-pine-900">No tienes acceso a este modulo</h1>
        <p class="mt-1.5 max-w-md text-sm text-pine-400">
          Tu rol no cuenta con permisos para esta seccion. Si crees que es un error, comunicate con
          direccion.
        </p>
      </div>
      <button
        type="button"
        class="btn btn-primary py-2.5"
        (click)="goHome()"
      >
        Volver al inicio
      </button>
    </div>
  `,
})
export class NotAuthorizedPage {
  private readonly router = inject(Router);
  private readonly access = inject(AccessService);

  protected goHome(): void {
    void this.router.navigateByUrl(this.access.landingPath());
  }
}
