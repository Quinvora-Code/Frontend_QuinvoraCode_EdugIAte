import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReportsService } from '../../core/api/reports.service';
import { SessionStore } from '../../core/auth/session.store';
import {
  ReportSectionOption,
  RiskLevel,
  SectionReportResponse,
  StudentPerformanceResponse,
} from '../../core/models/dashboard.models';
import { ToastService } from '../../core/ui/toast.service';
import { Chart } from '../../shared/charts/chart';
import { ChartCard, ChartTable } from '../../shared/charts/chart-card';
import { barOption, donutOption, gradeBandsOption } from '../../shared/charts/chart-options';
import { CHART, GRADE_BAND_LABELS, formatNumber } from '../../shared/charts/chart-theme';
import { RiskList } from '../../shared/components/risk-list';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Spinner } from '../../shared/ui/spinner';
import { StatCard } from '../dashboard/stat-card';

type RiskFilter = RiskLevel | 'ALL';

const RISK_FILTERS: { value: RiskFilter; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'HIGH', label: 'En riesgo' },
  { value: 'MEDIUM', label: 'En observacion' },
  { value: 'LOW', label: 'Sin riesgo' },
];

const RISK_COLORS: Record<string, string> = {
  'Sin riesgo': CHART.status.good,
  'En observacion': CHART.status.warning,
  'En riesgo': CHART.status.critical,
};

const RISK_ORDER: Record<RiskLevel, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };

const PASSING_SCORE = 11;

@Component({
  selector: 'app-reports-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Icon, Spinner, EmptyState, FormsModule, StatCard, Chart, ChartCard, RiskList],
  template: `
    <app-page-header
      title="Informes"
      [subtitle]="isTeacher() ? 'Rendimiento consolidado de tus salones' : 'Rendimiento consolidado por salon'"
    >
      <select
        class="field-control no-print w-auto min-w-56"
        [ngModel]="selectedSection()"
        (ngModelChange)="select($event)"
        [disabled]="loading()"
        aria-label="Salon"
      >
        @for (section of sections(); track section.id) {
          <option [ngValue]="section.id">{{ section.label }}</option>
        }
      </select>
      <button
        type="button"
        class="btn btn-secondary no-print"
        [disabled]="!report()?.students?.length"
        (click)="print()"
      >
        <app-icon name="printer" [size]="16" />
        Imprimir
      </button>
      <button
        type="button"
        class="btn btn-primary no-print"
        [class.is-busy]="exporting()"
        [disabled]="exporting() || !report()?.students?.length"
        (click)="exportCsv()"
      >
        <app-icon name="download" [size]="16" />
        Exportar CSV
      </button>
    </app-page-header>

    @if (loadingSections()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando salones" /></div>
    } @else if (!sections().length) {
      <section class="card">
        <app-empty-state
          icon="bar-chart"
          title="Sin salones disponibles"
          [description]="isTeacher() ? 'Aun no tienes cursos asignados en el anio vigente.' : 'No hay salones activos en el anio vigente.'"
        />
      </section>
    } @else if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Calculando informe" /></div>
    } @else if (report(); as data) {
      <div class="stagger mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <app-stat-card
          label="Alumnos"
          toneName="steel"
          icon="users"
          [value]="data.studentCount"
          [hint]="data.tutorName ? 'Tutor: ' + data.tutorName : 'Sin tutor asignado'"
        />
        <app-stat-card
          label="Asistencia"
          toneName="lime"
          icon="user-check"
          [value]="data.attendanceRate"
          [decimals]="1"
          suffix="%"
          [hint]="data.totalAbsences + ' faltas · ' + data.totalLates + ' tardanzas'"
        />
        <app-stat-card
          label="Promedio general"
          toneName="lilac"
          icon="star"
          [value]="data.averageScore"
          [decimals]="1"
          [hint]="passingHint()"
        />
        <app-stat-card
          label="Entregas realizadas"
          toneName="sun"
          icon="inbox"
          [value]="data.deliveryRate"
          [decimals]="1"
          suffix="%"
          hint="Trabajos entregados sobre asignados"
        />
        <app-stat-card
          label="Alumnos en riesgo"
          toneName="blush"
          icon="alert-circle"
          [value]="data.atRiskCount"
          [hint]="data.watchCount + ' en observacion'"
          [higherIsBetter]="false"
        />
      </div>

      <div class="stagger mb-5 grid gap-5 xl:grid-cols-3">
        <app-chart-card
          class="xl:col-span-2"
          title="Promedio por curso"
          [subtitle]="'Escala vigesimal · linea de aprobacion en ' + passing"
          [table]="coursesTable()"
          [empty]="!data.courseAverages.length"
          emptyLabel="Aun no hay calificaciones registradas"
        >
          <app-chart
            [option]="coursesOption()"
            [height]="coursesHeight()"
            [cycle]="true"
            label="Promedio por curso"
          />
        </app-chart-card>

        <app-chart-card
          title="Nivel de riesgo"
          subtitle="Segun asistencia, promedio y entregas"
          [table]="riskTable()"
          [empty]="!data.studentCount"
        >
          <app-chart [option]="riskOption()" [height]="coursesHeight()" [cycle]="true" label="Nivel de riesgo" />
        </app-chart-card>
      </div>

      <div class="stagger mb-5 grid gap-5 lg:grid-cols-2">
        <app-chart-card
          title="Niveles de logro"
          subtitle="Promedio de cada alumno segun la escala del MINEDU"
          [table]="bandsTable()"
          [empty]="!bandsTotal()"
          emptyLabel="Aun no hay promedios calculados"
        >
          <app-chart [option]="bandsOption()" [height]="240" [cycle]="true" label="Niveles de logro" />
        </app-chart-card>

        <app-chart-card
          title="Asistencia por alumno"
          subtitle="Los 8 porcentajes mas bajos del salon"
          [table]="lowAttendanceTable()"
          [empty]="!lowAttendance().length"
          emptyLabel="Aun no hay clases registradas"
        >
          <app-chart
            [option]="lowAttendanceOption()"
            [height]="240"
            [cycle]="true"
            label="Asistencia mas baja"
          />
        </app-chart-card>
      </div>

      <section class="card overflow-hidden">
        <header class="flex flex-wrap items-center justify-between gap-3 border-b border-navy-100 px-5 py-4">
          <div>
            <h2 class="text-sm font-semibold text-navy-900">Detalle por alumno</h2>
            <p class="mt-0.5 text-xs text-navy-400">
              {{ filteredStudents().length }} de {{ data.students.length }} alumnos
            </p>
          </div>
          <div class="no-print flex flex-wrap items-center gap-2">
            <div class="relative">
              <span class="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-navy-300">
                <app-icon name="search" [size]="15" />
              </span>
              <input
                type="search"
                class="field-control h-9 w-56 py-1 pl-9 text-sm"
                placeholder="Buscar alumno"
                [ngModel]="search()"
                (ngModelChange)="search.set($event)"
              />
            </div>
            <div class="tab-group">
              @for (option of riskFilters; track option.value) {
                <button
                  type="button"
                  class="tab px-3 py-1.5 text-xs"
                  [class.tab-active]="riskFilter() === option.value"
                  (click)="riskFilter.set(option.value)"
                >
                  {{ option.label }}
                  <span class="ml-1 opacity-70">{{ countOf(option.value) }}</span>
                </button>
              }
            </div>
          </div>
        </header>
        <app-risk-list [students]="filteredStudents()" [showSection]="false" />
      </section>
    }
  `,
})
export class ReportsPage implements OnInit {
  private readonly reports = inject(ReportsService);
  private readonly session = inject(SessionStore);
  private readonly toast = inject(ToastService);

  protected readonly passing = PASSING_SCORE;
  protected readonly riskFilters = RISK_FILTERS;
  protected readonly isTeacher = computed(() => this.session.role() === 'DOCENTE');

  protected readonly loadingSections = signal(true);
  protected readonly loading = signal(false);
  protected readonly exporting = signal(false);
  protected readonly sections = signal<ReportSectionOption[]>([]);
  protected readonly selectedSection = signal<number | null>(null);
  protected readonly report = signal<SectionReportResponse | null>(null);
  protected readonly search = signal('');
  protected readonly riskFilter = signal<RiskFilter>('ALL');

  protected readonly filteredStudents = computed(() => {
    const term = this.normalize(this.search());
    const filter = this.riskFilter();
    return [...(this.report()?.students ?? [])]
      .filter((student) => filter === 'ALL' || student.riskLevel === filter)
      .filter(
        (student) =>
          !term || this.normalize(student.name).includes(term) || student.code.toLowerCase().includes(term),
      )
      .sort((a, b) => RISK_ORDER[a.riskLevel] - RISK_ORDER[b.riskLevel] || a.name.localeCompare(b.name));
  });

  protected readonly passingHint = computed(() => {
    const students = this.report()?.students ?? [];
    const graded = students.filter((student) => student.averageScore !== undefined && student.averageScore !== null);
    if (!graded.length) {
      return 'Sin notas registradas';
    }
    const passing = graded.filter((student) => (student.averageScore ?? 0) >= PASSING_SCORE).length;
    return `${formatNumber((passing / graded.length) * 100, 0)}% aprobando`;
  });

  protected readonly coursesHeight = computed(() =>
    Math.max(260, (this.report()?.courseAverages.length ?? 0) * 38 + 50),
  );

  protected readonly coursesOption = computed(() => {
    const points = [...(this.report()?.courseAverages ?? [])].sort((a, b) => b.value - a.value);
    return barOption({
      points,
      name: 'Promedio',
      horizontal: true,
      max: 20,
      reference: { value: PASSING_SCORE, label: `Aprobatorio ${PASSING_SCORE}` },
    });
  });

  protected readonly coursesTable = computed<ChartTable>(() => ({
    columns: ['Curso', 'Promedio'],
    rows: (this.report()?.courseAverages ?? []).map((point) => [point.label, formatNumber(point.value)]),
  }));

  protected readonly riskOption = computed(() => {
    const data = this.report();
    const slices = (data?.riskDistribution ?? []).map((point) => ({
      name: point.label,
      value: point.value,
      color: RISK_COLORS[point.label] ?? CHART.status.neutral,
    }));
    return donutOption({
      slices,
      centerValue: `${data?.atRiskCount ?? 0}`,
      centerLabel: 'en riesgo',
      unit: ' alumnos',
    });
  });

  protected readonly riskTable = computed<ChartTable>(() => ({
    columns: ['Nivel', 'Alumnos'],
    rows: (this.report()?.riskDistribution ?? []).map((point) => [point.label, point.value]),
  }));

  protected readonly bandsOption = computed(() => gradeBandsOption(this.report()?.gradeBands ?? [], 'Alumnos'));

  protected readonly bandsTotal = computed(() =>
    (this.report()?.gradeBands ?? []).reduce((sum, point) => sum + point.value, 0),
  );

  protected readonly bandsTable = computed<ChartTable>(() => ({
    columns: ['Nivel de logro', 'Alumnos'],
    rows: (this.report()?.gradeBands ?? []).map((point) => [GRADE_BAND_LABELS[point.label] ?? point.label, point.value]),
  }));

  protected readonly lowAttendance = computed(() =>
    (this.report()?.students ?? [])
      .filter((student) => student.attendanceRate !== undefined && student.attendanceRate !== null)
      .sort((a, b) => (a.attendanceRate ?? 0) - (b.attendanceRate ?? 0))
      .slice(0, 8),
  );

  protected readonly lowAttendanceOption = computed(() => {
    const students = this.lowAttendance();
    return barOption({
      points: students.map((student) => ({ label: this.shortName(student.name), value: student.attendanceRate ?? 0 })),
      tooltipLabels: students.map((student) => student.name),
      categoryLabels: students.map((student) => this.shortName(student.name)),
      name: 'Asistencia',
      unit: '%',
      max: 100,
      reference: { value: 85, label: 'Meta 85%' },
    });
  });

  protected readonly lowAttendanceTable = computed<ChartTable>(() => ({
    columns: ['Alumno', 'Asistencia', 'Faltas'],
    rows: this.lowAttendance().map((student) => [
      student.name,
      `${formatNumber(student.attendanceRate ?? 0)}%`,
      student.absent,
    ]),
  }));

  ngOnInit(): void {
    this.reports.sections().subscribe({
      next: (sections) => {
        this.sections.set(sections);
        this.loadingSections.set(false);
        if (sections.length) {
          this.select(sections[0].id);
        }
      },
      error: () => this.loadingSections.set(false),
    });
  }

  protected select(sectionId: number): void {
    this.selectedSection.set(sectionId);
    this.loading.set(true);
    this.search.set('');
    this.riskFilter.set('ALL');
    this.reports.sectionReport(sectionId).subscribe({
      next: (report) => {
        this.report.set(report);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected countOf(filter: RiskFilter): number {
    const students = this.report()?.students ?? [];
    return filter === 'ALL' ? students.length : students.filter((student) => student.riskLevel === filter).length;
  }

  protected print(): void {
    window.print();
  }

  protected exportCsv(): void {
    const data = this.report();
    if (!data || this.exporting()) {
      return;
    }
    this.exporting.set(true);
    const header = [
      'Codigo',
      'Alumno',
      'Clases',
      'Presentes',
      'Tardanzas',
      'Faltas',
      'Justificadas',
      'Asistencia %',
      'Promedio',
      'Entregados',
      'Asignados',
      'Entregas %',
      'Riesgo',
      'Observaciones',
    ];
    const rows = this.filteredStudents().map((student) => [
      student.code,
      student.name,
      student.totalSessions,
      student.present,
      student.late,
      student.absent,
      student.justified,
      this.optional(student.attendanceRate),
      this.optional(student.averageScore),
      student.delivered,
      student.assigned,
      this.optional(student.deliveryRate),
      this.riskLabel(student),
      student.reasons.join(' | '),
    ]);
    const csv = [header, ...rows].map((row) => row.map((cell) => this.csvCell(cell)).join(',')).join('\r\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `informe-${data.sectionName.replaceAll(/\s+/g, '-').toLowerCase()}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    setTimeout(() => {
      this.exporting.set(false);
      this.toast.success('Informe exportado', `${rows.length} alumnos · ${data.sectionName}`);
    }, 400);
  }

  private riskLabel(student: StudentPerformanceResponse): string {
    return RISK_FILTERS.find((option) => option.value === student.riskLevel)?.label ?? student.riskLevel;
  }

  private shortName(name: string): string {
    const parts = name.split(/\s+/).filter(Boolean);
    return parts.length > 1 ? `${parts[0]} ${parts[1].charAt(0)}.` : name;
  }

  private optional(value?: number | null): string {
    return value === undefined || value === null ? '' : formatNumber(value);
  }

  private csvCell(value: string | number): string {
    const text = String(value);
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  }

  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replaceAll(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim();
  }
}
