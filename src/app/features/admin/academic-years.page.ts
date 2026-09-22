import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AcademicService } from '../../core/api/academic.service';
import {
  AcademicPeriodRequest,
  AcademicYearRequest,
  AcademicYearResponse,
} from '../../core/models/academic.models';
import { AlertsService } from '../../core/ui/alerts.service';
import { StatusBadge } from '../../shared/components/status-badge';
import { ACADEMIC_YEAR_STATUS } from '../../shared/labels';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Modal } from '../../shared/ui/modal';
import { PageHeader } from '../../shared/ui/page-header';
import { Spinner } from '../../shared/ui/spinner';

@Component({
  selector: 'app-academic-years-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, StatusBadge, Modal, Icon, Spinner, EmptyState, FormsModule, DatePipe],
  template: `
    <app-page-header title="Anios academicos" subtitle="Periodos y estado del anio escolar">
      <button
        type="button"
        class="btn btn-primary"
        (click)="openYearForm()"
      >
        <app-icon name="plus" [size]="16" />
        Nuevo anio
      </button>
    </app-page-header>

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando" /></div>
    } @else if (years().length) {
      <div class="space-y-4">
        @for (year of years(); track year.id) {
          <section class="card">
            <header
              class="flex flex-wrap items-center justify-between gap-3 border-b border-navy-50
                px-5 py-4"
            >
              <div>
                <div class="flex items-center gap-2.5">
                  <h2 class="text-lg font-semibold text-navy-900">{{ year.name }}</h2>
                  <app-status-badge [label]="statusOf(year).label" [tone]="statusOf(year).tone" />
                </div>
                <p class="mt-0.5 text-sm text-navy-400">
                  {{ year.startDate | date: 'd MMM y' }} — {{ year.endDate | date: 'd MMM y' }}
                </p>
              </div>
              <div class="flex flex-wrap gap-2">
                @if (year.status !== 'ACTIVE' && year.status !== 'CLOSED') {
                  <button
                    type="button"
                    class="rounded-xl bg-mint-100 px-3 py-1.5 text-xs font-semibold text-mint-600
                      transition hover:bg-mint-100/70"
                    [disabled]="acting()"
                    (click)="activate(year)"
                  >
                    Activar
                  </button>
                }
                @if (year.status !== 'CLOSED') {
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    (click)="openYearForm(year)"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    (click)="openPeriodForm(year)"
                  >
                    Agregar periodo
                  </button>
                  <button
                    type="button"
                    class="rounded-xl bg-blush-100 px-3 py-1.5 text-xs font-semibold text-blush-700
                      transition hover:bg-blush-200"
                    [disabled]="acting()"
                    (click)="close(year)"
                  >
                    Cerrar anio
                  </button>
                }
              </div>
            </header>

            <div class="p-4">
              @if (year.periods.length) {
                <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  @for (period of year.periods; track period.id) {
                    <article
                      class="rounded-xl border px-4 py-3"
                      [class]="
                        period.current
                          ? 'border-navy-300 bg-navy-50'
                          : 'border-navy-100 bg-surface'
                      "
                    >
                      <div class="flex items-start justify-between gap-2">
                        <div>
                          <p class="text-sm font-semibold text-navy-900">{{ period.name }}</p>
                          <p class="mt-0.5 text-xs text-navy-400">
                            {{ period.startDate | date: 'd MMM' }} —
                            {{ period.endDate | date: 'd MMM' }}
                          </p>
                        </div>
                        <button
                          type="button"
                          class="rounded-lg p-1 text-navy-300 transition hover:bg-navy-50
                            hover:text-blush-600"
                          [disabled]="acting()"
                          (click)="deletePeriod(period.id)"
                          aria-label="Eliminar periodo"
                        >
                          <app-icon name="x" [size]="14" />
                        </button>
                      </div>
                      @if (period.current) {
                        <span class="chip mt-2 bg-navy-800 text-white">En curso</span>
                      }
                    </article>
                  }
                </div>
              } @else {
                <p class="py-6 text-center text-sm text-navy-300">
                  Este anio aun no tiene periodos configurados
                </p>
              }
            </div>
          </section>
        }
      </div>
    } @else {
      <div class="card">
        <app-empty-state
          icon="calendar"
          title="Sin anios academicos"
          description="Registra el primer anio escolar para comenzar."
        />
      </div>
    }

    @if (yearFormOpen()) {
      <app-modal
        [title]="editingYear() ? 'Editar anio academico' : 'Nuevo anio academico'"
        (closed)="yearFormOpen.set(false)"
      >
        <div class="space-y-4">
          <div>
            <label class="field-label" for="year">Anio</label>
            <input id="year" type="number" min="2000" class="field-control" [(ngModel)]="yearDraft.year" />
          </div>
          <div>
            <label class="field-label" for="yearName">Nombre (opcional)</label>
            <input id="yearName" type="text" class="field-control" [(ngModel)]="yearDraft.name" />
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="field-label" for="startDate">Inicio</label>
              <input
                id="startDate"
                type="date"
                class="field-control"
                [(ngModel)]="yearDraft.startDate"
              />
            </div>
            <div>
              <label class="field-label" for="endDate">Fin</label>
              <input id="endDate" type="date" class="field-control" [(ngModel)]="yearDraft.endDate" />
            </div>
          </div>
        </div>
        <div modalFooter class="flex gap-2">
          <button
            type="button"
            class="btn btn-secondary"
            (click)="yearFormOpen.set(false)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-primary"
            [class.is-busy]="saving()"
            [disabled]="saving()"
            (click)="saveYear()"
          >
            Guardar
          </button>
        </div>
      </app-modal>
    }

    @if (periodFormOpen()) {
      <app-modal title="Nuevo periodo" subtitle="Bimestre o trimestre" (closed)="periodFormOpen.set(false)">
        <div class="space-y-4">
          <div>
            <label class="field-label" for="periodName">Nombre</label>
            <input
              id="periodName"
              type="text"
              class="field-control"
              placeholder="Bimestre I"
              [(ngModel)]="periodDraft.name"
            />
          </div>
          <div>
            <label class="field-label" for="ordinal">Orden</label>
            <input
              id="ordinal"
              type="number"
              min="1"
              max="8"
              class="field-control"
              [(ngModel)]="periodDraft.ordinal"
            />
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="field-label" for="periodStart">Inicio</label>
              <input
                id="periodStart"
                type="date"
                class="field-control"
                [(ngModel)]="periodDraft.startDate"
              />
            </div>
            <div>
              <label class="field-label" for="periodEnd">Fin</label>
              <input
                id="periodEnd"
                type="date"
                class="field-control"
                [(ngModel)]="periodDraft.endDate"
              />
            </div>
          </div>
        </div>
        <div modalFooter class="flex gap-2">
          <button
            type="button"
            class="btn btn-secondary"
            (click)="periodFormOpen.set(false)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-primary"
            [class.is-busy]="saving()"
            [disabled]="saving()"
            (click)="savePeriod()"
          >
            Guardar
          </button>
        </div>
      </app-modal>
    }
  `,
})
export class AcademicYearsPage implements OnInit {
  private readonly service = inject(AcademicService);
  private readonly alerts = inject(AlertsService);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly acting = signal(false);
  protected readonly years = signal<AcademicYearResponse[]>([]);
  protected readonly yearFormOpen = signal(false);
  protected readonly periodFormOpen = signal(false);
  protected readonly editingYear = signal<AcademicYearResponse | null>(null);
  protected readonly periodYear = signal<AcademicYearResponse | null>(null);

  protected yearDraft: AcademicYearRequest = this.emptyYear();
  protected periodDraft: AcademicPeriodRequest = this.emptyPeriod();

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.service.academicYears().subscribe({
      next: (years) => {
        this.years.set(years);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected openYearForm(year?: AcademicYearResponse): void {
    this.editingYear.set(year ?? null);
    this.yearDraft = year
      ? { year: year.year, name: year.name, startDate: year.startDate, endDate: year.endDate }
      : this.emptyYear();
    this.yearFormOpen.set(true);
  }

  protected async saveYear(): Promise<void> {
    const editing = this.editingYear();
    const draft = { ...this.yearDraft };
    if (!draft.name?.trim() || !draft.startDate || !draft.endDate) {
      await this.alerts.warning('Faltan datos', 'Completa el nombre y las fechas del anio escolar.');
      return;
    }
    if (draft.endDate <= draft.startDate) {
      await this.alerts.warning('Fechas invalidas', 'La fecha de fin debe ser posterior al inicio.');
      return;
    }
    const result = await this.alerts.run({
      title: editing ? 'Guardar cambios' : 'Registrar anio escolar',
      text: `${draft.name} (${draft.startDate} al ${draft.endDate}).`,
      confirmText: editing ? 'Si, guardar' : 'Si, registrar',
      action: () => (editing ? this.service.updateYear(editing.id, draft) : this.service.createYear(draft)),
      successTitle: editing ? 'Anio actualizado' : 'Anio registrado',
      busy: this.saving,
    });
    if (result) {
      this.yearFormOpen.set(false);
      this.load();
    }
  }

  protected openPeriodForm(year: AcademicYearResponse): void {
    this.periodYear.set(year);
    this.periodDraft = {
      name: `Bimestre ${year.periods.length + 1}`,
      ordinal: year.periods.length + 1,
      startDate: year.startDate,
      endDate: year.endDate,
    };
    this.periodFormOpen.set(true);
  }

  protected async savePeriod(): Promise<void> {
    const year = this.periodYear();
    const draft = { ...this.periodDraft };
    if (!year) {
      return;
    }
    if (!draft.name.trim() || !draft.startDate || !draft.endDate || draft.endDate <= draft.startDate) {
      await this.alerts.warning('Revisa el periodo', 'Ingresa un nombre y un rango de fechas valido.');
      return;
    }
    const result = await this.alerts.run({
      title: 'Agregar periodo',
      text: `${draft.name} en ${year.name}.`,
      confirmText: 'Si, agregar',
      action: () => this.service.addPeriod(year.id, draft),
      successTitle: 'Periodo agregado',
      busy: this.saving,
    });
    if (result) {
      this.periodFormOpen.set(false);
      this.load();
    }
  }

  protected async deletePeriod(periodId: number): Promise<void> {
    const result = await this.alerts.run({
      title: 'Eliminar periodo',
      text: 'El periodo se eliminara del anio escolar. Esta accion no se puede deshacer.',
      confirmText: 'Si, eliminar',
      tone: 'danger',
      action: () => this.service.deletePeriod(periodId),
      successTitle: 'Periodo eliminado',
      busy: this.acting,
    });
    if (result) {
      this.load();
    }
  }

  protected async activate(year: AcademicYearResponse): Promise<void> {
    const result = await this.alerts.run({
      title: `Activar ${year.name}`,
      text: 'Pasara a ser el anio vigente y el anio activo anterior quedara cerrado.',
      confirmText: 'Si, activar',
      tone: 'warning',
      action: () => this.service.activateYear(year.id),
      successTitle: 'Anio activado',
      successText: 'El anio anterior quedo cerrado.',
      busy: this.acting,
    });
    if (result) {
      this.load();
    }
  }

  protected async close(year: AcademicYearResponse): Promise<void> {
    const result = await this.alerts.run({
      title: `Cerrar ${year.name}`,
      text: 'El anio dejara de estar vigente. Esta accion no se puede deshacer.',
      confirmText: 'Si, cerrar',
      tone: 'danger',
      action: () => this.service.closeYear(year.id),
      successTitle: 'Anio cerrado',
      busy: this.acting,
    });
    if (result) {
      this.load();
    }
  }

  protected statusOf(year: AcademicYearResponse) {
    return ACADEMIC_YEAR_STATUS[year.status];
  }

  private emptyYear(): AcademicYearRequest {
    const nextYear = new Date().getFullYear() + 1;
    return {
      year: nextYear,
      name: '',
      startDate: `${nextYear}-03-01`,
      endDate: `${nextYear}-12-20`,
    };
  }

  private emptyPeriod(): AcademicPeriodRequest {
    return { name: '', ordinal: 1, startDate: '', endDate: '' };
  }
}
