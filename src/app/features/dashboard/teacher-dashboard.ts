import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../core/api/dashboard.service';
import { ClassState } from '../../core/models/attendance.models';
import { TeacherDashboardResponse } from '../../core/models/dashboard.models';
import { Chart } from '../../shared/charts/chart';
import { ChartCard, ChartTable } from '../../shared/charts/chart-card';
import {
  barOption,
  gradeBandsOption,
  stackedBarOption,
  trendLineOption,
} from '../../shared/charts/chart-options';
import { CHART, GRADE_BAND_LABELS, formatNumber, shortDate } from '../../shared/charts/chart-theme';
import { RiskList } from '../../shared/components/risk-list';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Spinner } from '../../shared/ui/spinner';
import { AnnouncementsPanel } from './announcements-panel';
import { StatCard } from './stat-card';

const STATE_STYLES: Record<ClassState, { card: string; label: string }> = {
  REALIZADO: { card: 'bg-lime-200 text-lime-700', label: 'Realizado' },
  EN_CURSO: { card: 'bg-sun-200 text-sun-900', label: 'En curso' },
  POR_EMPEZAR: { card: 'bg-lilac-200 text-lilac-700', label: 'Por empezar' },
};

const truncate = (value: string, length = 24): string =>
  value.length > length ? `${value.slice(0, length - 1)}…` : value;

@Component({
  selector: 'app-teacher-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    StatCard,
    AnnouncementsPanel,
    ChartCard,
    Chart,
    RiskList,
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
            {{ dashboard.assignedCourses }} cursos · {{ dashboard.assignedSections }} salones ·
            {{ dashboard.totalStudents }} alumnos
          </p>
        </div>
        <p class="text-sm font-medium text-navy-500">{{ today | date: 'EEEE, d MMM y' }}</p>
      </header>

      <div class="stagger mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <app-stat-card
          label="Trabajos publicados"
          toneName="sun"
          icon="folder"
          [value]="dashboard.publishedAssignments"
          [pad]="2"
          [hint]="dashboard.draftAssignments + ' en borrador'"
        />
        <app-stat-card
          label="Por revisar"
          toneName="blush"
          icon="inbox"
          [value]="dashboard.submissionsPendingReview"
          [pad]="2"
          hint="Entregas recibidas"
        />
        <app-stat-card
          label="Asistencia promedio"
          toneName="steel"
          icon="user-check"
          [value]="dashboard.attendanceRate"
          [decimals]="1"
          suffix="%"
          [hint]="dashboard.pendingAttendanceSessions + ' clases por registrar hoy'"
        />
        <app-stat-card
          label="Promedio de notas"
          toneName="lilac"
          icon="star"
          [value]="dashboard.averageScore"
          [decimals]="1"
          hint="Escala vigesimal"
        />
        <app-stat-card
          label="Alumnos en riesgo"
          toneName="plain"
          icon="alert-triangle"
          [value]="dashboard.atRiskCount"
          [hint]="dashboard.watchCount + ' en observacion'"
        />
      </div>

      <div class="stagger mb-5 grid gap-5 xl:grid-cols-3">
        <app-chart-card
          class="xl:col-span-2"
          title="Asistencia de los ultimos 30 dias"
          subtitle="Promedio diario de tus clases registradas"
          [table]="trendTable()"
          [empty]="!dashboard.attendanceTrend.length"
        >
          <app-chart [option]="trendOption()" [height]="250" label="Asistencia diaria" />
        </app-chart-card>

        <app-chart-card
          title="Distribucion de calificaciones"
          subtitle="Entregas calificadas por nivel de logro"
          [table]="bandsTable()"
          [empty]="!bandsTotal()"
        >
          <app-chart [option]="bandsOption()" [height]="250" [cycle]="true" label="Calificaciones por nivel" />
        </app-chart-card>
      </div>

      <div class="stagger mb-5 grid gap-5 xl:grid-cols-3">
        <app-chart-card
          title="Asistencia por salon"
          subtitle="Porcentaje acumulado del anio"
          [table]="sectionsTable()"
          [empty]="!dashboard.sectionAttendance.length"
        >
          <app-chart [option]="sectionsOption()" [height]="250" [cycle]="true" label="Asistencia por salon" />
        </app-chart-card>

        <app-chart-card
          class="xl:col-span-2"
          title="Avance de trabajos recientes"
          subtitle="Estado de las entregas de tus ultimos trabajos publicados"
          [table]="progressTable()"
          [empty]="!dashboard.assignmentProgress.length"
        >
          <app-chart [option]="progressOption()" [height]="progressHeight()" [cycle]="true" label="Avance de trabajos" />
        </app-chart-card>
      </div>

      <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div class="space-y-5">
          <section class="card overflow-hidden">
            <header class="flex items-center justify-between px-5 py-4">
              <div>
                <h2 class="text-base font-semibold text-navy-900">Alumnos que requieren atencion</h2>
                <p class="mt-0.5 text-xs text-navy-400">
                  Baja asistencia, promedio desaprobatorio o trabajos sin entregar
                </p>
              </div>
              <a routerLink="/docente/reportes" class="btn btn-secondary btn-sm">
                <app-icon name="bar-chart" [size]="14" />
                Ver reportes
              </a>
            </header>
            <app-risk-list [students]="dashboard.studentsAtRisk" />
          </section>

          <section class="card card-pad">
            <div class="mb-4 flex items-center justify-between">
              <h2 class="text-base font-semibold text-navy-900">Clases de hoy</h2>
              <a routerLink="/docente/asistencia" class="text-xs font-medium text-navy-500 hover:text-navy-800">
                Ir a asistencia
              </a>
            </div>
            @if (dashboard.todayClasses.length) {
              <ul class="stagger space-y-2.5">
                @for (item of dashboard.todayClasses; track item.scheduleSlotId) {
                  <li
                    class="card-interactive flex items-center justify-between gap-4 rounded-xl px-4 py-3"
                    [class]="styleOf(item.state).card"
                  >
                    <div class="min-w-0">
                      <p class="text-[11px] font-medium opacity-70">
                        {{ item.floor || item.room || 'Aula por asignar' }} · {{ styleOf(item.state).label }}
                      </p>
                      <p class="truncate text-sm font-semibold">{{ item.courseName }}</p>
                      <p class="text-xs opacity-80">{{ item.sectionName }}</p>
                    </div>
                    <div class="shrink-0 text-right">
                      <p class="text-sm font-semibold">{{ item.startTime }}</p>
                      <p class="text-[11px] font-medium opacity-80">
                        {{ item.attendanceTaken ? 'Asistencia tomada' : 'Sin asistencia' }}
                      </p>
                    </div>
                  </li>
                }
              </ul>
            } @else {
              <app-empty-state
                icon="calendar"
                title="Sin clases hoy"
                description="No tienes bloques programados para este dia."
              />
            }
          </section>
        </div>

        <div class="space-y-5">
          <app-announcements-panel [announcements]="dashboard.announcements" link="/docente/anuncios" />
          <section class="card">
            <header class="px-5 py-4">
              <h2 class="text-base font-semibold text-navy-900">Accesos rapidos</h2>
            </header>
            <div class="px-5 pb-5">
              @for (shortcut of shortcuts; track shortcut.path) {
                <a
                  [routerLink]="shortcut.path"
                  class="group flex items-center gap-3 border-t border-navy-50 py-3 first:border-t-0"
                >
                  <span
                    class="rounded-lg bg-navy-50 p-1.5 text-navy-600 transition-transform duration-300
                      group-hover:scale-110 group-hover:bg-navy-100"
                  >
                    <app-icon [name]="shortcut.icon" [size]="16" />
                  </span>
                  <span class="flex-1 text-sm font-medium text-navy-700 group-hover:text-navy-950">
                    {{ shortcut.label }}
                  </span>
                  <span class="transition-transform duration-300 group-hover:translate-x-1">
                    <app-icon name="chevron-right" [size]="14" />
                  </span>
                </a>
              }
            </div>
          </section>
        </div>
      </div>
    }
  `,
})
export class TeacherDashboard implements OnInit {
  private readonly service = inject(DashboardService);

  protected readonly today = new Date();
  protected readonly loading = signal(true);
  protected readonly data = signal<TeacherDashboardResponse | null>(null);

  protected readonly shortcuts = [
    { path: '/docente/trabajos', icon: 'folder', label: 'Crear un trabajo' },
    { path: '/docente/asistencia', icon: 'user-check', label: 'Registrar asistencia' },
    { path: '/docente/anuncios', icon: 'megaphone', label: 'Publicar un anuncio' },
    { path: '/docente/reportes', icon: 'bar-chart', label: 'Ver reportes de mis salones' },
  ];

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
    columns: ['Fecha', 'Asistencia'],
    rows: (this.data()?.attendanceTrend ?? []).map((point) => [
      shortDate(point.label),
      `${formatNumber(point.value)}%`,
    ]),
  }));

  protected readonly bandsOption = computed(() => gradeBandsOption(this.data()?.gradeBands ?? [], 'Entregas'));

  protected readonly bandsTotal = computed(() =>
    (this.data()?.gradeBands ?? []).reduce((sum, point) => sum + point.value, 0),
  );

  protected readonly bandsTable = computed<ChartTable>(() => ({
    columns: ['Nivel de logro', 'Entregas'],
    rows: (this.data()?.gradeBands ?? []).map((point) => [GRADE_BAND_LABELS[point.label] ?? point.label, point.value]),
  }));

  protected readonly sectionsOption = computed(() =>
    barOption({
      points: this.data()?.sectionAttendance ?? [],
      name: 'Asistencia',
      unit: '%',
      max: 100,
      reference: { value: 85, label: 'Meta' },
    }),
  );

  protected readonly sectionsTable = computed<ChartTable>(() => ({
    columns: ['Salon', 'Asistencia'],
    rows: (this.data()?.sectionAttendance ?? []).map((point) => [point.label, `${formatNumber(point.value)}%`]),
  }));

  protected readonly progressOption = computed(() => {
    const items = this.data()?.assignmentProgress ?? [];
    return stackedBarOption({
      categories: items.map((item) => truncate(item.title)),
      series: [
        { name: 'Calificados', values: items.map((item) => item.graded), color: CHART.series[0] },
        {
          name: 'Por calificar',
          values: items.map((item) => Math.max(0, item.submitted - item.graded)),
          color: CHART.series[1],
        },
        { name: 'Pendientes', values: items.map((item) => item.pending), color: CHART.series[2] },
      ],
    });
  });

  protected readonly progressHeight = computed(() =>
    Math.max(220, (this.data()?.assignmentProgress.length ?? 0) * 42 + 60),
  );

  protected readonly progressTable = computed<ChartTable>(() => ({
    columns: ['Trabajo', 'Curso', 'Calificados', 'Por calificar', 'Pendientes'],
    rows: (this.data()?.assignmentProgress ?? []).map((item) => [
      item.title,
      item.course,
      item.graded,
      Math.max(0, item.submitted - item.graded),
      item.pending,
    ]),
  }));

  ngOnInit(): void {
    this.service.teacher().subscribe({
      next: (response) => {
        this.data.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected styleOf(state: ClassState) {
    return STATE_STYLES[state];
  }
}
