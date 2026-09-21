import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AccessService } from '../../core/auth/access.service';
import { Icon } from '../../shared/ui/icon';

@Component({
  selector: 'app-not-found-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <span class="rounded-2xl bg-navy-50 p-4 text-navy-400">
        <app-icon name="search" [size]="32" />
      </span>
      <div>
        <h1 class="text-xl font-semibold text-navy-900">Pagina no encontrada</h1>
        <p class="mt-1.5 text-sm text-navy-400">La direccion que buscas no existe o fue movida.</p>
      </div>
      <button
        type="button"
        class="rounded-xl bg-navy-800 px-4 py-2.5 text-sm font-semibold text-white transition
          hover:bg-navy-900"
        (click)="goHome()"
      >
        Volver al inicio
      </button>
    </div>
  `,
})
export class NotFoundPage {
  private readonly router = inject(Router);
  private readonly access = inject(AccessService);

  protected goHome(): void {
    void this.router.navigateByUrl(this.access.landingPath());
  }
}
