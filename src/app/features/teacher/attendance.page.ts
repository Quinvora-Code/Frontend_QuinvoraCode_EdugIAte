import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AttendanceService } from '../../core/api/attendance.service';
import { errorMessageOf } from '../../core/http/error.interceptor';
import {
  AttendanceRecordRequest,
  AttendanceSessionResponse,
  AttendanceStatus,
  ClassState,
  TeacherClassResponse,
} from '../../core/models/attendance.models';
import { AlertsService } from '../../core/ui/alerts.service';
import { ToastService } from '../../core/ui/toast.service';
import { ATTENDANCE_STATUS } from '../../shared/labels';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Spinner } from '../../shared/ui/spinner';

const STATE_STYLE: Record<ClassState, string> = {
  REALIZADO: 'bg-lime-100 text-lime-700 border-lime-200',
  EN_CURSO: 'bg-sun-100 text-sun-900 border-sun-200',
  POR_EMPEZAR: 'bg-lilac-100 text-lilac-700 border-lilac-200',
};

const STATE_LABEL: Record<ClassState, string> = {
  REALIZADO: 'Realizado',
  EN_CURSO: 'En curso',
  POR_EMPEZAR: 'Por empezar',
};

const STATUSES: AttendanceStatus[] = ['PRESENT', 'LATE', 'ABSENT', 'JUSTIFIED'];

const STATUS_BUTTON: Record<AttendanceStatus, { active: string; idle: string }> = {
  PRESENT: {
    active: 'bg-mint-600 text-white border-mint-600',
    idle: 'border-navy-200 text-navy-500 hover:border-mint-600 hover:text-mint-600',
  },
  LATE: {
    active: 'bg-sun-400 text-sun-900 border-sun-400',
    idle: 'border-navy-200 text-navy-500 hover:border-sun-400 hover:text-sun-700',
  },
  ABSENT: {
    active: 'bg-blush-600 text-white border-blush-600',
    idle: 'border-navy-200 text-navy-500 hover:border-blush-600 hover:text-blush-600',
  },
  JUSTIFIED: {
    active: 'bg-steel-700 text-white border-steel-700',
    idle: 'border-navy-200 text-navy-500 hover:border-steel-700 hover:text-steel-700',
  },
};

@Component({
  selector: 'app-teacher-attendance-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Icon, Spinner, EmptyState, FormsModule, DatePipe],
  template: `
    <app-page-header title="Asistencia" subtitle="Registra la asistencia de cada clase">
      <input type="date" class="field-control w-auto" [(ngModel)]="selectedDate" (ngModelChange)="loadClasses()" />
    </app-page-header>

    <div class="grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
      <section class="card">
        <header class="border-b border-navy-50 px-5 py-3.5">
          <h2 class="text-sm font-semibold text-navy-800">Clases del dia</h2>
        </header>
        @if (loadingClasses()) {
          <div class="flex justify-center py-12"><app-spinner /></div>
        } @else if (classes().length) {
          <div class="space-y-2 p-3">
            @for (item of classes(); track item.scheduleSlotId) {
              <button
                type="button"
                class="card-interactive w-full rounded-xl border px-4 py-3 text-left"
                [class]="stateStyle(item.state)"
                [disabled]="loadingSession()"
                [class.ring-2]="session()?.courseAssignmentId === item.courseAssignmentId"
                [class.ring-navy-700]="session()?.courseAssignmentId === item.courseAssignmentId"
                (click)="openSession(item)"
              >
                <div class="flex items-center justify-between gap-2">
                  <p class="text-[11px] font-semibold opacity-70">
                    {{ item.startTime }} - {{ item.endTime }}
                  </p>
                  <span class="text-[11px] font-semibold">{{ stateLabel(item.state) }}</span>
                </div>
                <p class="mt-1 truncate text-sm font-semibold">{{ item.courseName }}</p>
                <p class="text-xs opacity-80">{{ item.sectionName }}</p>
                <p class="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium">
                  <app-icon [name]="item.attendanceTaken ? 'check-circle' : 'alert-circle'" [size]="13" />
                  {{ item.attendanceTaken ? 'Asistencia tomada' : 'Sin asistencia' }}
                </p>
              </button>
            }
          </div>
        } @else {
          <app-empty-state
            icon="calendar"
            title="Sin clases"
            description="No tienes bloques programados para esta fecha."
          />
        }
      </section>

      <section class="card">
        @if (loadingSession()) {
          <div class="flex justify-center py-20"><app-spinner label="Cargando alumnos" /></div>
        } @else if (session(); as current) {
          <header class="border-b border-navy-100 px-5 py-4">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 class="text-base font-semibold text-navy-900">{{ current.courseName }}</h2>
                <p class="mt-0.5 text-sm text-navy-400">
                  {{ current.sectionName }} · {{ current.sessionDate | date: 'd MMM y' }} ·
                  {{ current.startTime }} - {{ current.endTime }}
                </p>
              </div>
              <div class="text-right">
                <p class="text-xs font-medium text-navy-500">
                  {{ summaryLabel(current) }}
                </p>
                @if (current.withinLiveWindow) {
                  <p class="mt-0.5 text-[11px] text-mint-600">
                    Edicion libre hasta {{ current.editWindowEndsAt | date: 'h:mm a' }}
                  </p>
                } @else if (current.editable) {
                  <p class="mt-0.5 text-[11px] text-sun-700">
                    Te queda(n) {{ current.remainingEdits }} modificacion(es)
                  </p>
                } @else {
                  <p class="mt-0.5 text-[11px] text-blush-700">Sin ediciones disponibles</p>
                }
              </div>
            </div>
          </header>

          <div class="overflow-x-auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th class="w-10">#</th>
                  <th class="min-w-52">Alumno</th>
                  <th class="w-[320px]">Estado</th>
                  <th class="min-w-44">Observacion</th>
                </tr>
              </thead>
              <tbody>
                @for (record of draft(); track record.studentId; let i = $index) {
                  <tr>
                    <td class="text-navy-300">{{ i + 1 }}</td>
                    <td class="whitespace-nowrap">
                      <p class="font-medium text-navy-800">{{ record.studentName }}</p>
                      <p class="text-xs text-navy-400">{{ record.studentCode }}</p>
                    </td>
                    <td>
                      <div class="flex flex-nowrap gap-1">
                        @for (status of statuses; track status) {
                          <button
                            type="button"
                            class="whitespace-nowrap rounded-lg border px-2 py-1 text-[11px]
                              font-semibold transition disabled:cursor-not-allowed
                              disabled:opacity-50"
                            [class]="buttonClass(record.status, status)"
                            [class.status-pop]="record.status === status"
                            [disabled]="!current.editable"
                            (click)="setStatus(record.studentId, status)"
                          >
                            {{ labelOf(status) }}
                          </button>
                        }
                      </div>
                      @if (record.status === 'LATE') {
                        <input
                          type="number"
                          min="0"
                          max="600"
                          class="field-control mt-2 h-8 w-32 py-1 text-xs"
                          placeholder="Minutos tarde"
                          [ngModel]="record.minutesLate"
                          (ngModelChange)="setMinutes(record.studentId, $event)"
                          [disabled]="!current.editable"
                        />
                      }
                    </td>
                    <td>
                      <input
                        type="text"
                        class="field-control h-9 py-1 text-xs"
                        placeholder="Opcional"
                        [ngModel]="record.remarks"
                        (ngModelChange)="setRemarks(record.studentId, $event)"
                        [disabled]="!current.editable"
                      />
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (current.editable) {
            <footer
              class="flex flex-wrap items-center justify-between gap-3 border-t border-navy-100
                px-5 py-4"
            >
              @if (!current.withinLiveWindow) {
                <input
                  type="text"
                  class="field-control max-w-xs"
                  placeholder="Motivo de la correccion"
                  [(ngModel)]="reason"
                />
              } @else {
                <p class="text-xs text-navy-400">
                  Marca el estado de cada alumno y guarda el registro.
                </p>
              }
              <div class="flex gap-2">
                <button
                  type="button"
                  class="btn btn-secondary"
                  [disabled]="saving()"
                  (click)="markAll('PRESENT')"
                >
                  <app-icon name="check-circle" [size]="16" />
                  <span>Todos presentes</span>
                </button>
                <button
                  type="button"
                  class="btn btn-primary"
                  [class.is-busy]="saving()"
                  [disabled]="saving()"
                  (click)="save()"
                >
                  <app-icon name="save" [size]="16" />
                  <span>Guardar asistencia</span>
                </button>
              </div>
            </footer>
          }
        } @else {
          <app-empty-state
            icon="user-check"
            title="Selecciona una clase"
            description="Elige un bloque de la izquierda para registrar la asistencia."
          />
        }
      </section>
    </div>
  `,
})
export class TeacherAttendancePage implements OnInit {
  private readonly service = inject(AttendanceService);
  private readonly toast = inject(ToastService);
  private readonly alerts = inject(AlertsService);

  protected readonly statuses = STATUSES;
  protected readonly loadingClasses = signal(true);
  protected readonly loadingSession = signal(false);
  protected readonly saving = signal(false);
  protected readonly classes = signal<TeacherClassResponse[]>([]);
  protected readonly session = signal<AttendanceSessionResponse | null>(null);
  protected readonly draft = signal<
    { studentId: number; studentCode: string; studentName: string; status: AttendanceStatus; remarks: string; minutesLate: number | null }[]
  >([]);

  protected selectedDate = new Date().toISOString().slice(0, 10);
  protected reason = '';

  ngOnInit(): void {
    this.loadClasses();
  }

  protected loadClasses(): void {
    this.loadingClasses.set(true);
    this.session.set(null);
    this.service.myClasses(this.selectedDate).subscribe({
      next: (response) => {
        this.classes.set(response);
        this.loadingClasses.set(false);
      },
      error: () => this.loadingClasses.set(false),
    });
  }

  protected openSession(item: TeacherClassResponse): void {
    this.loadingSession.set(true);
    this.reason = '';
    this.service
      .openSession({
        courseAssignmentId: item.courseAssignmentId,
        scheduleSlotId: item.scheduleSlotId,
        sessionDate: this.selectedDate,
      })
      .subscribe({
        next: (session) => {
          this.applySession(session);
          this.loadingSession.set(false);
        },
        error: (error: unknown) => {
          this.loadingSession.set(false);
          this.toast.error(errorMessageOf(error));
        },
      });
  }

  protected setStatus(studentId: number, status: AttendanceStatus): void {
    this.draft.update((records) =>
      records.map((record) =>
        record.studentId === studentId
          ? { ...record, status, minutesLate: status === 'LATE' ? record.minutesLate : null }
          : record,
      ),
    );
  }

  protected setRemarks(studentId: number, remarks: string): void {
    this.draft.update((records) =>
      records.map((record) => (record.studentId === studentId ? { ...record, remarks } : record)),
    );
  }

  protected setMinutes(studentId: number, minutesLate: number | null): void {
    this.draft.update((records) =>
      records.map((record) => (record.studentId === studentId ? { ...record, minutesLate } : record)),
    );
  }

  protected markAll(status: AttendanceStatus): void {
    this.draft.update((records) => records.map((record) => ({ ...record, status })));
  }

  protected async save(): Promise<void> {
    const current = this.session();
    if (!current || this.saving()) {
      return;
    }
    if (!current.withinLiveWindow && !this.reason.trim()) {
      await this.alerts.warning('Motivo requerido', 'Indica el motivo de la correccion antes de guardar.');
      return;
    }

    const records: AttendanceRecordRequest[] = this.draft().map((record) => ({
      studentId: record.studentId,
      status: record.status,
      remarks: record.remarks || null,
      minutesLate: record.status === 'LATE' ? record.minutesLate : null,
    }));

    const counts = this.countDraft();
    const text = current.withinLiveWindow
      ? `${counts.PRESENT} presentes, ${counts.LATE} tardanzas, ${counts.ABSENT} faltas y ${counts.JUSTIFIED} justificadas.`
      : `Esta correccion consumira una de tus ${current.remainingEdits} modificacion(es) disponibles.`;

    const session = await this.alerts.run({
      title: current.withinLiveWindow ? 'Guardar asistencia' : 'Registrar correccion',
      text,
      confirmText: 'Si, guardar',
      tone: current.withinLiveWindow ? 'primary' : 'warning',
      action: () => this.service.save(current.id, { records, reason: this.reason || null }),
      successTitle: 'Asistencia guardada',
      successText: (saved) => `${saved.summary.present} presentes de ${saved.summary.total} alumnos`,
      busy: this.saving,
    });
    if (session) {
      this.applySession(session);
      this.refreshClassState(session);
    }
  }

  private countDraft(): Record<AttendanceStatus, number> {
    const counts: Record<AttendanceStatus, number> = { PRESENT: 0, LATE: 0, ABSENT: 0, JUSTIFIED: 0 };
    for (const record of this.draft()) {
      counts[record.status]++;
    }
    return counts;
  }

  protected buttonClass(current: AttendanceStatus, status: AttendanceStatus): string {
    return current === status ? STATUS_BUTTON[status].active : STATUS_BUTTON[status].idle;
  }

  protected labelOf(status: AttendanceStatus): string {
    return ATTENDANCE_STATUS[status].label;
  }

  protected stateStyle(state: ClassState): string {
    return STATE_STYLE[state];
  }

  protected stateLabel(state: ClassState): string {
    return STATE_LABEL[state];
  }

  protected summaryLabel(session: AttendanceSessionResponse): string {
    const summary = session.summary;
    return `${summary.present} presentes · ${summary.late} tardanzas · ${summary.absent} faltas`;
  }

  private applySession(session: AttendanceSessionResponse): void {
    this.session.set(session);
    this.draft.set(
      session.records.map((record) => ({
        studentId: record.studentId,
        studentCode: record.studentCode,
        studentName: record.studentName,
        status: record.status,
        remarks: record.remarks ?? '',
        minutesLate: record.minutesLate ?? null,
      })),
    );
  }

  private refreshClassState(session: AttendanceSessionResponse): void {
    this.classes.update((items) =>
      items.map((item) =>
        item.courseAssignmentId === session.courseAssignmentId
          ? { ...item, attendanceTaken: true, attendanceSessionId: session.id }
          : item,
      ),
    );
  }
}
