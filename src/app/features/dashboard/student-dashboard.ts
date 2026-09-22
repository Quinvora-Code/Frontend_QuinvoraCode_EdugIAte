import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../core/api/dashboard.service';
import { StudentDashboardResponse } from '../../core/models/dashboard.models';
import { Chart } from '../../shared/charts/chart';
import { ChartCard, ChartTable } from '../../shared/charts/chart-card';
import {
  barOption,
  donutOption,
  gradeBandsOption,
  trendLineOption,
} from '../../shared/charts/chart-options';
import { CHART, GRADE_BAND_LABELS, formatNumber, shortDate } from '../../shared/charts/chart-theme';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Spinner } from '../../shared/ui/spinner';
import { AnnouncementsPanel } from './announcements-panel';
import { StatCard } from './stat-card';

const SLOT_TONES = [
  'bg-lilac-200 text-lilac-700',
  'bg-lime-200 text-lime-700',
  'bg-blush-100 text-blush-700',
];

@Component({
  selector: 'app-student-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    StatCard,
    AnnouncementsPanel,
    ChartCard,
    Chart,
    Icon,
    Spinner,
    EmptyState,
    RouterLink,
    DatePipe,
  ],
  template: `
    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando tu panel" /></div>
    } @else if (data(); as dashboard) {
      <header class="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-navy-900">Dashboard</h1>
          <p class="mt-1 text-sm text-navy-400">
            {{ dashboard.sectionName }} · Anio academico {{ dashboard.academicYear }}
          </p>
        </div>
        <p class="text-sm font-medium text-navy-500">{{ today | date: 'EEEE, d MMM y' }}</p>
      </header>

      <div class="stagger mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <app-stat-card
          label="Total de tareas"
          toneName="sun"
          icon="check-square"
          [value]="dashboard.totalAssignments"
          [pad]="2"
          [hint]="dashboard.pendingAssignments + ' pendientes'"
        />
        <app-stat-card
          label="Asistencia"
          toneName="blush"
          icon="user-check"
          [value]="dashboard.attendance.attendanceRate"
          [decimals]="1"
          suffix="%"
          [hint]="dashboard.attendance.absenceRate + '% faltas'"
        />
        <app-stat-card
          label="Aprobados"
          toneName="steel"
          icon="star"
          [value]="dashboard.approvedCount"
          [pad]="2"
          [hint]="dashboard.failedCount + ' desaprobados'"
        />
        <app-stat-card
          label="Mi promedio"
          toneName="lilac"
          icon="activity"
          [value]="dashboard.averageScore"
          [decimals]="1"
          [delta]="averageDelta()"
          deltaSuffix=" vs salon"
          [hint]="dashboard.sectionAverageScore ? 'Salon: ' + fmt(dashboard.sectionAverageScore) : ''"
        />
      </div>

      <div class="stagger mb-5 grid gap-5 xl:grid-cols-3">
        <app-chart-card
          class="xl:col-span-2"
          title="Asistencia semanal"
          subtitle="Porcentaje de clases asistidas en las ultimas 8 semanas"
          [table]="trendTable()"
          [empty]="!dashboard.attendanceTrend.length"
        >
          <app-chart [option]="trendOption()" [height]="250" label="Asistencia semanal" />
        </app-chart-card>

        <app-chart-card
          title="Mis asistencias"
          [subtitle]="dashboard.attendance.total + ' registros en el anio'"
          [table]="attendanceTable()"
          [empty]="!dashboard.attendance.total"
        >
          <app-chart [option]="attendanceOption()" [height]="250" [cycle]="true" label="Asistencias por estado" />
        </app-chart-card>
      </div>

      <div class="stagger mb-5 grid gap-5 xl:grid-cols-3">
        <app-chart-card
          class="xl:col-span-2"
          title="Promedio por curso"
          subtitle="Escala vigesimal · la linea marca la nota aprobatoria"
          [table]="coursesTable()"
          [empty]="!dashboard.courseAverages.length"
        >
          <app-chart
            [option]="coursesOption()"
            [height]="coursesHeight()"
            [cycle]="true"
            label="Promedio por curso"
          />
        </app-chart-card>

        <app-chart-card
          title="Mis notas por nivel de logro"
          subtitle="Trabajos calificados segun la escala del MINEDU"
          [table]="bandsTable()"
          [empty]="!bandsTotal()"
        >
          <app-chart [option]="bandsOption()" [height]="250" [cycle]="true" label="Notas por nivel" />
        </app-chart-card>
      </div>

      <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div class="space-y-5">
          <section class="card card-pad">
            <div class="mb-4 flex items-center justify-between">
              <h2 class="text-base font-semibold text-navy-900">Clases de hoy</h2>
              <a routerLink="/alumno/horario" class="text-xs font-medium text-navy-500 hover:text-navy-800">
                Ver horario
              </a>
            </div>

            @if (dashboard.todayClasses.length) {
              <ul class="stagger space-y-2.5">
                @for (slot of dashboard.todayClasses; track slot.id; let i = $index) {
                  <li
                    class="card-interactive flex items-center justify-between gap-4 rounded-xl px-4 py-3"
                    [class]="toneFor(i)"
                  >
                    <div class="min-w-0">
                      <p class="text-[11px] font-medium opacity-70">
                        {{ slot.floor || slot.room || 'Aula por asignar' }}
                      </p>
                      <p class="truncate text-sm font-semibold">{{ slot.courseName }}</p>
                      <p class="text-xs opacity-80">{{ slot.teacherName }}</p>
                    </div>
                    <p class="shrink-0 text-sm font-semibold">{{ slot.startTime }}</p>
                  </li>
                }
              </ul>
            } @else {
              <app-empty-state
                icon="calendar"
                title="Sin clases programadas"
                description="Hoy no tienes clases en tu horario."
              />
            }
          </section>

          <section class="card card-pad">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="text-base font-semibold text-navy-900">Avance de entregas</h2>
                <p class="mt-0.5 text-xs text-navy-400">
                  {{ dashboard.submittedAssignments }} de {{ dashboard.totalAssignments }} trabajos entregados
                </p>
              </div>
              <p class="text-2xl font-bold text-navy-900">{{ fmt(dashboard.completionRate) }}%</p>
            </div>
            <div class="meter mt-4 bg-navy-50">
              <div class="meter-fill bg-navy-600" [style.width.%]="dashboard.completionRate"></div>
            </div>
            @if (dashboard.missingAssignments) {
              <p class="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-blush-700">
                <app-icon name="alert-circle" [size]="14" />
                {{ dashboard.missingAssignments }} trabajo(s) no entregado(s) a tiempo
              </p>
            }
          </section>
        </div>

        <div class="space-y-5">
          <app-announcements-panel [announcements]="dashboard.announcements" link="/alumno/anuncios" />

          <section class="card">
            <header class="flex items-center justify-between px-5 py-4">
              <h2 class="text-base font-semibold text-navy-900">Proximas entregas</h2>
              <a routerLink="/alumno/trabajos" class="text-xs font-medium text-navy-500 hover:text-navy-800">
                Ver todo
              </a>
            </header>
            <div class="px-5 pb-5">
              @for (item of dashboard.upcomingAssignments; track item.id) {
                <a
                  [routerLink]="['/alumno/trabajos', item.id]"
                  class="group flex items-start gap-3 border-t border-navy-50 py-3 first:border-t-0"
                >
                  <span
                    class="mt-0.5 rounded-lg bg-sun-100 p-1.5 text-sun-700 transition-transform
                      duration-300 group-hover:rotate-[-8deg] group-hover:scale-110"
                  >
                    <app-icon name="check-square" [size]="16" />
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-sm font-medium text-navy-800 group-hover:text-navy-950">
                      {{ item.title }}
                    </span>
                    <span class="mt-0.5 block text-xs text-navy-400">
                      {{ item.courseName }} · vence {{ item.dueDate | date: 'd MMM, h:mm a' }}
                    </span>
                  </span>
                </a>
              } @empty {
                <p class="border-t border-navy-50 py-8 text-center text-sm text-navy-300">
                  Sin entregas proximas
                </p>
              }
            </div>
          </section>
        </div>
      </div>
    }
  `,
})
export class StudentDashboard implements OnInit {
  private readonly service = inject(DashboardService);

  protected readonly today = new Date();
  protected readonly loading = signal(true);
  protected readonly data = signal<StudentDashboardResponse | null>(null);

  protected readonly averageDelta = computed(() => {
    const dashboard = this.data();
    if (!dashboard?.averageScore || !dashboard.sectionAverageScore) {
      return null;
    }
    return Math.round((dashboard.averageScore - dashboard.sectionAverageScore) * 10) / 10;
  });

  protected readonly trendOption = computed(() =>
    trendLineOption({
      points: this.data()?.attendanceTrend ?? [],
      name: 'Asistencia',
      unit: '%',
      min: 0,
      max: 100,
      reference: { value: 85, label: 'Meta 85%' },
    }),
  );

  protected readonly trendTable = computed<ChartTable>(() => ({
    columns: ['Semana', 'Asistencia'],
    rows: (this.data()?.attendanceTrend ?? []).map((point) => [
      shortDate(point.label),
      `${formatNumber(point.value)}%`,
    ]),
  }));

  protected readonly attendanceOption = computed(() => {
    const attendance = this.data()?.attendance;
    return donutOption({
      slices: [
        { name: 'Presente', value: attendance?.present ?? 0, color: CHART.status.good },
        { name: 'Tardanza', value: attendance?.late ?? 0, color: CHART.status.warning },
        { name: 'Justificado', value: attendance?.justified ?? 0, color: CHART.status.neutral },
        { name: 'Falta', value: attendance?.absent ?? 0, color: CHART.status.critical },
      ],
      centerValue: `${formatNumber(attendance?.attendanceRate ?? 0)}%`,
      centerLabel: 'asistencia',
    });
  });

  protected readonly attendanceTable = computed<ChartTable>(() => {
    const attendance = this.data()?.attendance;
    return {
      columns: ['Estado', 'Registros'],
      rows: [
        ['Presente', attendance?.present ?? 0],
        ['Tardanza', attendance?.late ?? 0],
        ['Justificado', attendance?.justified ?? 0],
        ['Falta', attendance?.absent ?? 0],
      ],
    };
  });

  protected readonly coursesOption = computed(() =>
    barOption({
      points: this.data()?.courseAverages ?? [],
      name: 'Promedio',
      horizontal: true,
      max: 20,
      reference: { value: 11, label: 'Aprobatorio' },
    }),
  );

  protected readonly coursesHeight = computed(() =>
    Math.max(220, (this.data()?.courseAverages.length ?? 0) * 44 + 40),
  );

  protected readonly coursesTable = computed<ChartTable>(() => ({
    columns: ['Curso', 'Promedio'],
    rows: (this.data()?.courseAverages ?? []).map((point) => [point.label, formatNumber(point.value)]),
  }));

  protected readonly bandsOption = computed(() => gradeBandsOption(this.data()?.gradeBands ?? [], 'Trabajos'));

  protected readonly bandsTotal = computed(() =>
    (this.data()?.gradeBands ?? []).reduce((sum, point) => sum + point.value, 0),
  );

  protected readonly bandsTable = computed<ChartTable>(() => ({
    columns: ['Nivel de logro', 'Trabajos'],
    rows: (this.data()?.gradeBands ?? []).map((point) => [
      GRADE_BAND_LABELS[point.label] ?? point.label,
      point.value,
    ]),
  }));

  ngOnInit(): void {
    this.service.student().subscribe({
      next: (response) => {
        this.data.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected fmt(value: number): string {
    return formatNumber(value);
  }

  protected toneFor(index: number): string {
    return SLOT_TONES[index % SLOT_TONES.length];
  }
}
