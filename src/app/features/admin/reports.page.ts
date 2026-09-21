import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AcademicService } from '../../core/api/academic.service';
import { AttendanceService } from '../../core/api/attendance.service';
import { PeopleService } from '../../core/api/people.service';
import { SectionResponse } from '../../core/models/academic.models';
import { AttendanceSummaryResponse } from '../../core/models/attendance.models';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Spinner } from '../../shared/ui/spinner';

interface ReportRow {
  studentId: number;
  studentCode: string;
  studentName: string;
  summary: AttendanceSummaryResponse;
}

@Component({
  selector: 'app-reports-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Icon, Spinner, EmptyState, FormsModule, DecimalPipe],
  template: `
    <app-page-header title="Reportes" subtitle="Asistencia consolidada por salon">
      <select
        class="field-control w-auto min-w-56"
        [(ngModel)]="selectedSection"
        (ngModelChange)="load()"
      >
        @for (section of sections(); track section.id) {
          <option [ngValue]="section.id">{{ section.displayName }}</option>
        }
      </select>
      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-xl border border-navy-200 px-3.5 py-2 text-sm
          font-semibold text-navy-600 transition hover:bg-navy-50
          disabled:cursor-not-allowed disabled:opacity-50"
        [disabled]="!rows().length"
        (click)="exportCsv()"
      >
        <app-icon name="download" [size]="16" />
        Exportar CSV
      </button>
    </app-page-header>

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Calculando reporte" /></div>
    } @else if (rows().length) {
      <div class="mb-5 grid gap-4 sm:grid-cols-4">
        <div class="card card-pad">
          <p class="text-sm text-navy-400">Alumnos</p>
          <p class="mt-1 text-3xl font-bold text-navy-900">{{ rows().length }}</p>
        </div>
        <div class="card card-pad">
          <p class="text-sm text-navy-400">Asistencia promedio</p>
          <p class="mt-1 text-3xl font-bold text-mint-600">
            {{ averageAttendance() | number: '1.0-1' }}%
          </p>
        </div>
        <div class="card card-pad">
          <p class="text-sm text-navy-400">Total de faltas</p>
          <p class="mt-1 text-3xl font-bold text-blush-700">{{ totalAbsences() }}</p>
        </div>
        <div class="card card-pad">
          <p class="text-sm text-navy-400">Total de tardanzas</p>
          <p class="mt-1 text-3xl font-bold text-sun-700">{{ totalLates() }}</p>
        </div>
      </div>

      <section class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th class="w-10">#</th>
                <th>Alumno</th>
                <th>Codigo</th>
                <th>Registros</th>
                <th>Presentes</th>
                <th>Tardanzas</th>
                <th>Faltas</th>
                <th>Asistencia</th>
              </tr>
            </thead>
            <tbody>
              @for (row of rows(); track row.studentId; let i = $index) {
                <tr>
                  <td class="text-navy-300">{{ i + 1 }}</td>
                  <td class="whitespace-nowrap font-medium text-navy-800">{{ row.studentName }}</td>
                  <td class="font-mono text-xs text-navy-500">{{ row.studentCode }}</td>
                  <td class="text-sm">{{ row.summary.total }}</td>
                  <td class="text-sm text-mint-600">{{ row.summary.present }}</td>
                  <td class="text-sm text-sun-700">{{ row.summary.late }}</td>
                  <td class="text-sm text-blush-700">{{ row.summary.absent }}</td>
                  <td>
                    <div class="flex items-center gap-2">
                      <div class="h-1.5 w-20 overflow-hidden rounded-full bg-navy-50">
                        <div
                          class="h-full rounded-full"
                          [class]="row.summary.attendanceRate >= 80 ? 'bg-mint-600' : 'bg-blush-600'"
                          [style.width.%]="row.summary.attendanceRate"
                        ></div>
                      </div>
                      <span class="text-sm font-semibold text-navy-800">
                        {{ row.summary.attendanceRate }}%
                      </span>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    } @else {
      <div class="card">
        <app-empty-state
          icon="bar-chart"
          title="Sin datos"
          description="Este salon aun no tiene alumnos matriculados o asistencias registradas."
        />
      </div>
    }
  `,
})
export class ReportsPage implements OnInit {
  private readonly academic = inject(AcademicService);
  private readonly people = inject(PeopleService);
  private readonly attendance = inject(AttendanceService);

  protected readonly loading = signal(true);
  protected readonly sections = signal<SectionResponse[]>([]);
  protected readonly rows = signal<ReportRow[]>([]);

  protected selectedSection: number | null = null;

  ngOnInit(): void {
    this.academic.sections().subscribe({
      next: (sections) => {
        this.sections.set(sections);
        this.selectedSection = sections[0]?.id ?? null;
        this.load();
      },
      error: () => this.loading.set(false),
    });
  }

  protected load(): void {
    if (!this.selectedSection) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.people.enrollmentsBySection(this.selectedSection).subscribe({
      next: (enrollments) => {
        if (!enrollments.length) {
          this.rows.set([]);
          this.loading.set(false);
          return;
        }
        forkJoin(
          enrollments.map((enrollment) =>
            this.attendance.studentAttendance(enrollment.studentId),
          ),
        ).subscribe({
          next: (results) => {
            this.rows.set(
              enrollments.map((enrollment, index) => ({
                studentId: enrollment.studentId,
                studentCode: enrollment.studentCode,
                studentName: enrollment.studentName,
                summary: results[index].summary,
              })),
            );
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
      },
      error: () => this.loading.set(false),
    });
  }

  protected averageAttendance(): number {
    const rows = this.rows().filter((row) => row.summary.total > 0);
    if (!rows.length) {
      return 0;
    }
    return rows.reduce((total, row) => total + row.summary.attendanceRate, 0) / rows.length;
  }

  protected totalAbsences(): number {
    return this.rows().reduce((total, row) => total + row.summary.absent, 0);
  }

  protected totalLates(): number {
    return this.rows().reduce((total, row) => total + row.summary.late, 0);
  }

  protected exportCsv(): void {
    const section = this.sections().find((item) => item.id === this.selectedSection);
    const header = 'Codigo,Alumno,Registros,Presentes,Tardanzas,Faltas,Justificados,Asistencia\n';
    const body = this.rows()
      .map((row) =>
        [
          row.studentCode,
          `"${row.studentName}"`,
          row.summary.total,
          row.summary.present,
          row.summary.late,
          row.summary.absent,
          row.summary.justified,
          `${row.summary.attendanceRate}%`,
        ].join(','),
      )
      .join('\n');

    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `asistencia-${section?.displayName ?? 'salon'}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }
}
