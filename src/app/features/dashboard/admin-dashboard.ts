import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../core/api/dashboard.service';
import { AccessService } from '../../core/auth/access.service';
import { AdminDashboardResponse } from '../../core/models/dashboard.models';
import { Chart } from '../../shared/charts/chart';
import { ChartCard, ChartTable } from '../../shared/charts/chart-card';
import {
  barOption,
  donutOption,
  gradeBandsOption,
  shareBarOption,
  trendLineOption,
} from '../../shared/charts/chart-options';
import { CHART, GRADE_BAND_LABELS, formatNumber, shortDate } from '../../shared/charts/chart-theme';
import { RiskList } from '../../shared/components/risk-list';
import { Icon } from '../../shared/ui/icon';
import { Spinner } from '../../shared/ui/spinner';
import { AnnouncementsPanel } from './announcements-panel';
import { StatCard } from './stat-card';

const YEAR_STATUS: Record<string, string> = {
  PLANNING: 'En planificacion',
  ACTIVE: 'Activo',
  CLOSED: 'Cerrado',
};

@Component({
  selector: 'app-admin-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatCard, AnnouncementsPanel, ChartCard, Chart, RiskList, Icon, Spinner, RouterLink, DatePipe],
  template: `
    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando indicadores" /></div>
    } @else if (data(); as dashboard) {
      <header class="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-navy-900">Dashboard</h1>
          <p class="mt-1 text-sm text-navy-400">
            Anio academico {{ dashboard.academicYear }} ·
            <span class="font-medium">{{ yearStatus(dashboard.academicYearStatus) }}</span> ·
            {{ dashboard.enrollments }} matriculas en {{ dashboard.sections }} salones
          </p>
        </div>
        <p class="text-sm font-medium text-navy-500">{{ today | date: 'EEEE, d MMM y' }}</p>
      </header>

      <div class="stagger mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <app-stat-card
          label="Alumnos activos"
          toneName="sun"
          icon="users"
          [value]="dashboard.activeStudents"
          [hint]="dashboard.inactiveStudents + ' inactivos'"
        />
        <app-stat-card
          label="Docentes"
          toneName="lilac"
          icon="user"
          [value]="dashboard.activeTeachers"
          [hint]="dashboard.activeCourses + ' cursos activos'"
        />
        <app-stat-card
          label="Asistencia de la semana"
          toneName="blush"
          icon="user-check"
          [value]="dashboard.attendanceOverview.thisWeekRate"
          [decimals]="1"
          suffix="%"
          [delta]="dashboard.attendanceOverview.weekDelta"
          deltaSuffix=" pts"
          [hint]="dashboard.attendanceOverview.sessionsTakenToday + '/' + dashboard.attendanceOverview.sessionsScheduledToday + ' clases hoy'"
        />
        <app-stat-card
          label="Entregas realizadas"
          toneName="steel"
          icon="inbox"
          [value]="dashboard.submissionOverview.deliveryRate"
          [decimals]="1"
          suffix="%"
          [hint]="dashboard.submissionOverview.delivered + ' de ' + dashboard.submissionOverview.total"
        />
        <app-stat-card
          label="Promedio institucional"
          toneName="lime"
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
          title="Asistencia institucional · 30 dias"
          subtitle="Porcentaje diario de alumnos presentes en clases registradas"
          [table]="trendTable()"
          [empty]="!dashboard.attendanceTrend.length"
        >
          <app-chart [option]="trendOption()" [height]="260" label="Asistencia institucional" />
        </app-chart-card>

        <app-chart-card
          title="Estado de entregas"
          [subtitle]="dashboard.submissionOverview.total + ' entregas asignadas'"
          [table]="submissionsTable()"
          [empty]="!dashboard.submissionOverview.total"
        >
          <app-chart [option]="submissionsOption()" [height]="260" [cycle]="true" label="Estado de entregas" />
        </app-chart-card>
      </div>

      <div class="stagger mb-5 grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <app-chart-card
          title="Asistencia por grado"
          subtitle="Acumulado del anio"
          [table]="gradeAttendanceTable()"
          [empty]="!dashboard.attendanceByGrade.length"
        >
          <app-chart [option]="gradeAttendanceOption()" [height]="240" [cycle]="true" label="Asistencia por grado" />
        </app-chart-card>

        <app-chart-card
          title="Matricula por grado"
          subtitle="Alumnos con matricula vigente"
          [table]="enrollmentTable()"
          [empty]="!dashboard.enrollmentByGrade.length"
        >
          <app-chart [option]="enrollmentOption()" [height]="240" [cycle]="true" label="Matricula por grado" />
        </app-chart-card>

        <app-chart-card
          title="Distribucion de calificaciones"
          subtitle="Todas las entregas calificadas del anio"
          [table]="bandsTable()"
          [empty]="!bandsTotal()"
        >
          <app-chart [option]="bandsOption()" [height]="240" [cycle]="true" label="Calificaciones por nivel" />
        </app-chart-card>
      </div>

      <div class="stagger mb-5 grid gap-5 xl:grid-cols-3">
        <app-chart-card
          title="Carga docente"
          subtitle="Horas semanales asignadas"
          [table]="workloadTable()"
          [empty]="!dashboard.teacherWorkload.length"
        >
          <app-chart
            [option]="workloadOption()"
            [height]="workloadHeight()"
            [cycle]="true"
            label="Carga docente"
          />
        </app-chart-card>

        <div class="space-y-5">
          <app-chart-card
            title="Composicion por genero"
            subtitle="Alumnos matriculados"
            [table]="genderTable()"
            [empty]="!dashboard.genderDistribution.length"
          >
            <app-chart [option]="genderOption()" [height]="90" label="Composicion por genero" />
          </app-chart-card>

          <section class="card card-interactive card-pad">
            <div class="mb-4 flex items-center justify-between">
              <h2 class="text-sm font-semibold text-navy-900">Ocupacion de salones</h2>
              <a routerLink="/admin/salones" class="text-xs font-medium text-navy-500 hover:text-navy-800">
                Gestionar
              </a>
            </div>
            <div class="space-y-3.5">
              @for (section of dashboard.sectionOccupancy; track section.sectionId) {
                <div>
                  <div class="mb-1.5 flex items-center justify-between text-xs">
                    <span class="font-medium text-navy-700">{{ section.sectionName }}</span>
                    <span class="text-navy-400">
                      {{ section.enrolled }}/{{ section.capacity }} · {{ fmt(section.occupancyRate) }}%
                    </span>
                  </div>
                  <div class="meter bg-navy-50">
                    <div class="meter-fill bg-navy-500" [style.width.%]="min(section.occupancyRate, 100)"></div>
                  </div>
                </div>
              }
            </div>
          </section>
        </div>

        <div class="space-y-5">
          <app-announcements-panel [announcements]="dashboard.announcements" link="/admin/anuncios" />
          @if (dashboard.recentActivity.length) {
            <section class="card card-interactive">
              <header class="flex items-center justify-between px-5 py-4">
                <h2 class="text-sm font-semibold text-navy-900">Actividad reciente</h2>
                <a routerLink="/direccion/auditoria" class="text-xs font-medium text-navy-500 hover:text-navy-800">
                  Auditoria
                </a>
              </header>
              <ol class="relative px-5 pb-5">
                @for (log of dashboard.recentActivity; track log.id) {
                  <li class="relative border-l border-navy-100 pb-4 pl-4 last:pb-0">
                    <span class="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-navy-500 ring-2 ring-white"></span>
                    <p class="text-xs font-semibold text-navy-800">{{ log.username || 'Sistema' }}</p>
                    <p class="text-xs text-navy-500">{{ log.detail || log.action }}</p>
                    <p class="mt-0.5 text-[11px] text-navy-300">{{ log.createdAt | date: 'd MMM, h:mm a' }}</p>
                  </li>
                }
              </ol>
            </section>
          }
        </div>
      </div>

      <section class="card overflow-hidden">
        <header class="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div>
            <h2 class="text-base font-semibold text-navy-900">Alumnos que requieren atencion</h2>
            <p class="mt-0.5 text-xs text-navy-400">
              Los casos mas criticos de la institucion segun asistencia, notas y entregas
            </p>
          </div>
          @if (canReports()) {
            <a routerLink="/admin/reportes" class="btn btn-secondary btn-sm">
              <app-icon name="bar-chart" [size]="14" />
              Ver todos
            </a>
          }
        </header>
        <app-risk-list [students]="dashboard.studentsAtRisk" />
      </section>
    }
  `,
})
export class AdminDashboard implements OnInit {
  private readonly service = inject(DashboardService);
  private readonly access = inject(AccessService);

  protected readonly today = new Date();
  protected readonly loading = signal(true);
  protected readonly data = signal<AdminDashboardResponse | null>(null);
  protected readonly canReports = computed(() => this.access.canView('ADMIN_REPORTS'));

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
    rows: (this.data()?.attendanceTrend ?? []).map((point) => [shortDate(point.label), `${formatNumber(point.value)}%`]),
  }));

  protected readonly submissionsOption = computed(() => {
    const overview = this.data()?.submissionOverview;
    const graded = overview?.graded ?? 0;
    const delivered = overview?.delivered ?? 0;
    const total = overview?.total ?? 0;
    return donutOption({
      slices: [
        { name: 'Calificadas', value: graded, color: CHART.series[0] },
        { name: 'Por calificar', value: Math.max(0, delivered - graded), color: CHART.series[1] },
        { name: 'Pendientes', value: Math.max(0, total - delivered), color: CHART.series[2] },
      ],
      centerValue: `${formatNumber(overview?.deliveryRate ?? 0)}%`,
      centerLabel: 'entregadas',
    });
  });

  protected readonly submissionsTable = computed<ChartTable>(() => {
    const overview = this.data()?.submissionOverview;
    const graded = overview?.graded ?? 0;
    const delivered = overview?.delivered ?? 0;
    const total = overview?.total ?? 0;
    return {
      columns: ['Estado', 'Entregas'],
      rows: [
        ['Calificadas', graded],
        ['Por calificar', Math.max(0, delivered - graded)],
        ['Pendientes', Math.max(0, total - delivered)],
      ],
    };
  });

  protected readonly gradeAttendanceOption = computed(() =>
    barOption({
      points: this.data()?.attendanceByGrade ?? [],
      name: 'Asistencia',
      unit: '%',
      max: 100,
      reference: { value: 85, label: 'Meta' },
    }),
  );

  protected readonly gradeAttendanceTable = computed<ChartTable>(() => ({
    columns: ['Grado', 'Asistencia'],
    rows: (this.data()?.attendanceByGrade ?? []).map((point) => [point.label, `${formatNumber(point.value)}%`]),
  }));

  protected readonly enrollmentOption = computed(() =>
    barOption({ points: this.data()?.enrollmentByGrade ?? [], name: 'Alumnos', decimals: 0 }),
  );

  protected readonly enrollmentTable = computed<ChartTable>(() => ({
    columns: ['Grado', 'Alumnos'],
    rows: (this.data()?.enrollmentByGrade ?? []).map((point) => [point.label, point.value]),
  }));

  protected readonly bandsOption = computed(() => gradeBandsOption(this.data()?.gradeBands ?? [], 'Entregas'));

  protected readonly bandsTotal = computed(() =>
    (this.data()?.gradeBands ?? []).reduce((sum, point) => sum + point.value, 0),
  );

  protected readonly bandsTable = computed<ChartTable>(() => ({
    columns: ['Nivel de logro', 'Entregas'],
    rows: (this.data()?.gradeBands ?? []).map((point) => [GRADE_BAND_LABELS[point.label] ?? point.label, point.value]),
  }));

  protected readonly workloadOption = computed(() =>
    barOption({
      points: this.data()?.teacherWorkload ?? [],
      name: 'Horas semanales',
      unit: ' h',
      horizontal: true,
      decimals: 0,
    }),
  );

  protected readonly workloadHeight = computed(() =>
    Math.max(200, (this.data()?.teacherWorkload.length ?? 0) * 40 + 40),
  );

  protected readonly workloadTable = computed<ChartTable>(() => ({
    columns: ['Docente', 'Horas semanales'],
    rows: (this.data()?.teacherWorkload ?? []).map((point) => [point.label, point.value]),
  }));

  protected readonly genderOption = computed(() =>
    shareBarOption(
      (this.data()?.genderDistribution ?? []).map((point, index) => ({
        name: point.label,
        value: point.value,
        color: CHART.series[index % CHART.series.length],
      })),
      ' alumnos',
    ),
  );

  protected readonly genderTable = computed<ChartTable>(() => ({
    columns: ['Genero', 'Alumnos'],
    rows: (this.data()?.genderDistribution ?? []).map((point) => [point.label, point.value]),
  }));

  ngOnInit(): void {
    this.service.admin().subscribe({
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

  protected min(value: number, max: number): number {
    return Math.min(value, max);
  }

  protected yearStatus(status: string): string {
    return YEAR_STATUS[status] ?? status;
  }
}
