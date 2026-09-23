import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/api/admin.service';
import { AuditLogResponse } from '../../core/models/dashboard.models';
import { PageResponse, emptyPage } from '../../core/models/api.models';
import { EmptyState } from '../../shared/ui/empty-state';
import { PageHeader } from '../../shared/ui/page-header';
import { Paginator } from '../../shared/ui/paginator';
import { Spinner } from '../../shared/ui/spinner';

@Component({
  selector: 'app-audit-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Paginator, Spinner, EmptyState, FormsModule, DatePipe],
  template: `
    <app-page-header title="Auditoria" subtitle="Bitacora de acciones realizadas en el sistema">
      <input
        type="search"
        class="field-control w-auto min-w-56"
        placeholder="Filtrar por accion (ej. LOGIN)"
        [(ngModel)]="action"
        (ngModelChange)="load(0)"
      />
      <input type="date" class="field-control w-auto" [(ngModel)]="from" (ngModelChange)="load(0)" />
      <input type="date" class="field-control w-auto" [(ngModel)]="to" (ngModelChange)="load(0)" />
    </app-page-header>

    <section class="card overflow-hidden">
      @if (loading()) {
        <div class="flex justify-center py-16"><app-spinner label="Cargando bitacora" /></div>
      } @else if (page().content.length) {
        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Usuario</th>
                <th>Accion</th>
                <th>Entidad</th>
                <th>Detalle</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              @for (log of page().content; track log.id) {
                <tr>
                  <td class="whitespace-nowrap text-sm">
                    {{ log.createdAt | date: 'd MMM y, h:mm a' }}
                  </td>
                  <td class="whitespace-nowrap text-sm font-medium text-pine-800">
                    {{ log.username || 'Sistema' }}
                  </td>
                  <td>
                    <span class="chip bg-pine-50 font-mono text-[11px] text-pine-600">
                      {{ log.action }}
                    </span>
                  </td>
                  <td class="text-sm text-pine-500">
                    {{ log.entityType || '-' }}
                    @if (log.entityId) {
                      <span class="text-pine-300">#{{ log.entityId }}</span>
                    }
                  </td>
                  <td class="max-w-md text-sm text-pine-500">{{ log.detail || '-' }}</td>
                  <td class="whitespace-nowrap font-mono text-xs text-pine-400">
                    {{ log.ipAddress || '-' }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-paginator
          [page]="page().page"
          [size]="page().size"
          [totalElements]="page().totalElements"
          [totalPages]="page().totalPages"
          [first]="page().first"
          [last]="page().last"
          (pageChange)="load($event)"
        />
      } @else {
        <app-empty-state
          icon="list"
          title="Sin registros"
          description="No hay acciones registradas para este filtro."
        />
      }
    </section>
  `,
})
export class AuditPage implements OnInit {
  private readonly admin = inject(AdminService);

  protected readonly loading = signal(true);
  protected readonly page = signal<PageResponse<AuditLogResponse>>(emptyPage());

  protected action = '';
  protected from = '';
  protected to = '';

  ngOnInit(): void {
    this.load(0);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.admin
      .auditLogs(
        page,
        25,
        this.action || undefined,
        undefined,
        this.from ? `${this.from}T00:00:00Z` : undefined,
        this.to ? `${this.to}T23:59:59Z` : undefined,
      )
      .subscribe({
        next: (response) => {
          this.page.set(response);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }
}
