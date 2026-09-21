import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AcademicService } from '../../core/api/academic.service';
import { AttendanceService } from '../../core/api/attendance.service';
import { errorMessageOf } from '../../core/http/error.interceptor';
import { AcademicYearResponse } from '../../core/models/academic.models';
import { AttendanceSettingsRequest } from '../../core/models/attendance.models';
import { ToastService } from '../../core/ui/toast.service';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Spinner } from '../../shared/ui/spinner';

@Component({
  selector: 'app-attendance-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Icon, Spinner, FormsModule],
  template: `
    <app-page-header
      title="Configuracion de asistencias"
      subtitle="Define cuanto tiempo y cuantas veces puede editar el docente"
    >
      <select class="field-control w-auto min-w-40" [(ngModel)]="selectedYear" (ngModelChange)="load()">
        @for (year of years(); track year.id) {
          <option [ngValue]="year.id">{{ year.year }}</option>
        }
      </select>
    </app-page-header>

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando configuracion" /></div>
    } @else {
      <div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section class="card card-pad space-y-5">
          <div>
            <label class="field-label" for="lateTolerance">
              Tolerancia de tardanza (minutos)
            </label>
            <input
              id="lateTolerance"
              type="number"
              min="0"
              max="120"
              class="field-control"
              [(ngModel)]="draft.lateToleranceMinutes"
            />
            <p class="mt-1.5 text-xs text-navy-400">
              Minutos despues del inicio de clase en que un alumno se considera tardanza.
            </p>
          </div>

          <div>
            <label class="field-label" for="editWindow">
              Ventana de edicion libre (minutos)
            </label>
            <input
              id="editWindow"
              type="number"
              min="0"
              max="1440"
              class="field-control"
              [(ngModel)]="draft.editWindowMinutes"
            />
            <p class="mt-1.5 text-xs text-navy-400">
              Durante la clase y hasta estos minutos despues de terminada, el docente puede
              modificar la asistencia sin limite.
            </p>
          </div>

          <div>
            <label class="field-label" for="postWindowLimit">
              Modificaciones despues de la ventana
            </label>
            <input
              id="postWindowLimit"
              type="number"
              min="0"
              max="20"
              class="field-control"
              [(ngModel)]="draft.postWindowEditLimit"
            />
            <p class="mt-1.5 text-xs text-navy-400">
              Cuantas veces mas puede corregir el docente una vez cerrada la ventana. Por defecto 1.
            </p>
          </div>

          <div class="rounded-xl border border-navy-100 px-4 py-3.5">
            <label class="flex items-center gap-3 text-sm font-medium text-navy-700">
              <input
                type="checkbox"
                class="h-4 w-4 accent-navy-700"
                [(ngModel)]="draft.allowBackdatedSessions"
              />
              Permitir registrar asistencias de dias anteriores
            </label>
            @if (draft.allowBackdatedSessions) {
              <div class="mt-3">
                <label class="field-label" for="backdateLimit">Dias hacia atras permitidos</label>
                <input
                  id="backdateLimit"
                  type="number"
                  min="0"
                  max="30"
                  class="field-control"
                  [(ngModel)]="draft.backdateLimitDays"
                />
              </div>
            }
          </div>

          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl bg-navy-800 px-5 py-2.5 text-sm
              font-semibold text-white transition hover:bg-navy-900
              disabled:cursor-not-allowed disabled:opacity-60"
            [disabled]="saving()"
            (click)="save()"
          >
            @if (saving()) {
              <app-spinner [size]="16" />
            }
            Guardar configuracion
          </button>
        </section>

        <aside class="card card-pad h-fit">
          <span class="inline-flex rounded-xl bg-navy-50 p-2.5 text-navy-600">
            <app-icon name="info" [size]="20" />
          </span>
          <h2 class="mt-3 text-sm font-semibold text-navy-900">Como funciona</h2>
          <ul class="mt-3 space-y-3 text-xs leading-relaxed text-navy-500">
            <li>
              <strong class="text-navy-700">Durante la clase:</strong> el docente marca y corrige
              las veces que necesite.
            </li>
            <li>
              <strong class="text-navy-700">Ventana de gracia:</strong> se mantiene la edicion libre
              por los minutos configurados despues de la hora de fin.
            </li>
            <li>
              <strong class="text-navy-700">Despues:</strong> solo dispone del numero de
              modificaciones configurado, y cada una queda registrada con su motivo.
            </li>
          </ul>
        </aside>
      </div>
    }
  `,
})
export class AttendanceSettingsPage implements OnInit {
  private readonly attendance = inject(AttendanceService);
  private readonly academic = inject(AcademicService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly years = signal<AcademicYearResponse[]>([]);

  protected selectedYear: number | null = null;
  protected draft: AttendanceSettingsRequest = {
    lateToleranceMinutes: 15,
    editWindowMinutes: 60,
    postWindowEditLimit: 1,
    allowBackdatedSessions: false,
    backdateLimitDays: 0,
  };

  ngOnInit(): void {
    this.academic.academicYears().subscribe({
      next: (years) => {
        this.years.set(years);
        this.selectedYear =
          years.find((year) => year.status === 'ACTIVE')?.id ?? years[0]?.id ?? null;
        this.load();
      },
      error: () => this.loading.set(false),
    });
  }

  protected load(): void {
    if (!this.selectedYear) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.attendance.settings(this.selectedYear).subscribe({
      next: (settings) => {
        this.draft = {
          lateToleranceMinutes: settings.lateToleranceMinutes,
          editWindowMinutes: settings.editWindowMinutes,
          postWindowEditLimit: settings.postWindowEditLimit,
          allowBackdatedSessions: settings.allowBackdatedSessions,
          backdateLimitDays: settings.backdateLimitDays,
        };
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected save(): void {
    if (!this.selectedYear || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.attendance.updateSettings(this.selectedYear, this.draft).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success('Configuracion guardada', 'Aplica de inmediato a los docentes');
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.toast.error(errorMessageOf(error));
      },
    });
  }
}
