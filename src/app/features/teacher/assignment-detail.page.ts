import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AssignmentsService } from '../../core/api/assignments.service';
import { SubmissionsService } from '../../core/api/submissions.service';
import {
  AssignmentResponse,
  AttachmentResponse,
  SubmissionResponse,
} from '../../core/models/assignment.models';
import { AlertsService } from '../../core/ui/alerts.service';
import { ToastService } from '../../core/ui/toast.service';
import { AttachmentList } from '../../shared/components/attachment-list';
import { StatusBadge } from '../../shared/components/status-badge';
import { ASSIGNMENT_STATUS, SUBMISSION_STATUS } from '../../shared/labels';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Modal } from '../../shared/ui/modal';
import { Spinner } from '../../shared/ui/spinner';
import { QuizBuilder } from './quiz-builder';

@Component({
  selector: 'app-teacher-assignment-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AttachmentList,
    StatusBadge,
    QuizBuilder,
    Modal,
    Icon,
    Spinner,
    EmptyState,
    RouterLink,
    FormsModule,
    DatePipe,
  ],
  template: `
    <a
      routerLink="/docente/trabajos"
      class="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-pine-500
        transition hover:text-pine-800"
    >
      <app-icon name="arrow-left" [size]="16" />
      Volver a trabajos
    </a>

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando trabajo" /></div>
    } @else if (assignment(); as work) {
      <section class="card card-pad mb-5">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="min-w-0">
            <p class="text-[11px] font-semibold uppercase tracking-wide text-pine-300">
              {{ work.courseName }} · {{ work.sectionName }}
            </p>
            <h1 class="mt-1 text-2xl font-semibold tracking-tight text-pine-900">{{ work.title }}</h1>
            <div class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-pine-500">
              <span class="inline-flex items-center gap-1.5">
                <app-icon name="clock" [size]="15" />
                Vence {{ work.dueDate | date: 'd MMM y, h:mm a' }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <app-icon name="star" [size]="15" />
                {{ work.maxScore }} puntos
              </span>
              <app-status-badge [label]="statusOf(work).label" [tone]="statusOf(work).tone" />
            </div>
          </div>
          @if (work.stats; as stats) {
            <div class="grid grid-cols-3 gap-4 text-center">
              <div>
                <p class="text-2xl font-bold text-pine-900">{{ stats.submitted }}</p>
                <p class="text-[11px] text-pine-400">Entregados</p>
              </div>
              <div>
                <p class="text-2xl font-bold text-mint-600">{{ stats.graded }}</p>
                <p class="text-[11px] text-pine-400">Calificados</p>
              </div>
              <div>
                <p class="text-2xl font-bold text-sun-700">{{ stats.pending }}</p>
                <p class="text-[11px] text-pine-400">Pendientes</p>
              </div>
            </div>
          }
        </div>

        <div class="mt-5 border-t border-pine-50 pt-4">
          <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-pine-300">
            Material del trabajo
          </p>
          <app-attachment-list
            [attachments]="work.attachments"
            [removable]="true"
            emptyLabel="Aun no adjuntaste material"
            (removed)="removeAttachment($event)"
          />
          <div class="mt-3 grid gap-3 sm:grid-cols-2">
            <label
              class="group flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2
                border-dashed border-pine-200 px-4 py-3 text-sm font-medium text-pine-500
                transition hover:border-pine-400 hover:bg-pine-50"
              [class.pointer-events-none]="busy()"
              [class.opacity-60]="busy()"
            >
              <span class="transition-transform duration-300 group-hover:-translate-y-0.5">
                <app-icon name="upload" [size]="18" />
              </span>
              Adjuntar archivo
              <input type="file" class="hidden" [disabled]="busy()" (change)="uploadFile($event)" />
            </label>
            <div class="flex gap-2">
              <input
                type="url"
                class="field-control"
                placeholder="https://material-de-apoyo"
                [(ngModel)]="linkUrl"
              />
              <button
                type="button"
                class="btn btn-secondary shrink-0 px-3"
                [class.is-busy]="busy()"
                [disabled]="busy() || !linkUrl.trim()"
                (click)="addLink()"
                aria-label="Agregar enlace"
              >
                <app-icon name="link" [size]="18" />
              </button>
            </div>
          </div>
        </div>
      </section>

      @if (work.type === 'QUIZ') {
        <app-quiz-builder [assignmentId]="work.id" class="mb-5 block" />
      }

      <section class="card overflow-hidden">
        <header class="flex items-center justify-between border-b border-pine-100 px-5 py-4">
          <h2 class="text-base font-semibold text-pine-900">Entregas de los alumnos</h2>
          <button
            type="button"
            class="btn-icon"
            (click)="loadSubmissions()"
            aria-label="Actualizar"
          >
            <app-icon name="refresh" [size]="16" />
          </button>
        </header>

        @if (submissions().length) {
          <div class="overflow-x-auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Alumno</th>
                  <th>Estado</th>
                  <th>Enviado</th>
                  <th>Adjuntos</th>
                  <th>Nota</th>
                  <th class="text-right">Accion</th>
                </tr>
              </thead>
              <tbody>
                @for (item of submissions(); track item.id) {
                  <tr>
                    <td>
                      <p class="font-medium text-pine-800">{{ item.studentName }}</p>
                      <p class="text-xs text-pine-400">{{ item.studentCode }}</p>
                    </td>
                    <td>
                      <app-status-badge
                        [label]="submissionStatusOf(item).label"
                        [tone]="submissionStatusOf(item).tone"
                      />
                    </td>
                    <td class="whitespace-nowrap text-sm">
                      @if (item.submittedAt) {
                        {{ item.submittedAt | date: 'd MMM, h:mm a' }}
                        @if (item.late) {
                          <span class="ml-1 text-xs font-semibold text-blush-700">tardia</span>
                        }
                      } @else {
                        <span class="text-pine-300">Sin enviar</span>
                      }
                    </td>
                    <td class="text-sm text-pine-500">{{ item.attachments.length }}</td>
                    <td class="font-semibold text-pine-900">
                      {{ item.score !== undefined && item.score !== null ? item.score : '-' }}
                    </td>
                    <td class="text-right">
                      <button
                        type="button"
                        class="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-pine-600
                          transition hover:bg-pine-50 disabled:cursor-not-allowed
                          disabled:opacity-40"
                        [disabled]="item.status === 'PENDING'"
                        (click)="openGrade(item)"
                      >
                        Revisar
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <app-empty-state
            icon="inbox"
            title="Sin entregas"
            description="Publica el trabajo para que los alumnos puedan entregarlo."
          />
        }
      </section>
    }

    @if (grading(); as target) {
      <app-modal
        title="Calificar entrega"
        [subtitle]="target.studentName"
        (closed)="grading.set(null)"
      >
        <div class="space-y-4">
          <app-attachment-list [attachments]="target.attachments" emptyLabel="El alumno no adjunto archivos" />

          @if (target.studentNote) {
            <div class="rounded-xl bg-pine-50 px-4 py-3">
              <p class="text-xs font-semibold uppercase tracking-wide text-pine-400">
                Comentario del alumno
              </p>
              <p class="mt-1 text-sm text-pine-700">{{ target.studentNote }}</p>
            </div>
          }

          <div>
            <label class="field-label" for="score">Nota (maximo {{ target.maxScore }})</label>
            <input
              id="score"
              type="number"
              min="0"
              [max]="target.maxScore"
              step="0.5"
              class="field-control"
              [(ngModel)]="score"
            />
            @if (target.late) {
              <p class="mt-1.5 text-xs text-sun-700">
                La entrega fue tardia, se aplicara la penalidad configurada.
              </p>
            }
          </div>

          <div>
            <label class="field-label" for="feedback">Retroalimentacion</label>
            <textarea id="feedback" rows="3" class="field-control" [(ngModel)]="feedback"></textarea>
          </div>

          <label class="flex items-center gap-3 text-sm font-medium text-pine-700">
            <input type="checkbox" class="h-4 w-4 accent-pine-700" [(ngModel)]="returnToStudent" />
            Devolver al alumno para que vea las observaciones
          </label>
        </div>

        <div modalFooter class="flex gap-2">
          <button
            type="button"
            class="btn btn-secondary"
            (click)="grading.set(null)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="saving()"
            (click)="saveGrade()"
            [class.is-busy]="saving()"
          >
            Guardar nota
          </button>
        </div>
      </app-modal>
    }
  `,
})
export class TeacherAssignmentDetailPage implements OnInit {
  readonly assignmentId = input.required<string>();

  private readonly assignments = inject(AssignmentsService);
  private readonly submissionsService = inject(SubmissionsService);
  private readonly toast = inject(ToastService);
  private readonly alerts = inject(AlertsService);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly busy = signal(false);
  protected readonly assignment = signal<AssignmentResponse | null>(null);
  protected readonly submissions = signal<SubmissionResponse[]>([]);
  protected readonly grading = signal<SubmissionResponse | null>(null);

  protected linkUrl = '';
  protected score: number | null = null;
  protected feedback = '';
  protected returnToStudent = true;

  ngOnInit(): void {
    this.loadAssignment();
    this.loadSubmissions();
  }

  protected loadAssignment(): void {
    this.assignments.get(Number(this.assignmentId())).subscribe({
      next: (work) => {
        this.assignment.set(work);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected loadSubmissions(): void {
    this.submissionsService.byAssignment(Number(this.assignmentId())).subscribe({
      next: (items) => this.submissions.set(items),
      error: () => undefined,
    });
  }

  protected async uploadFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    const result = await this.alerts.task({
      loadingTitle: 'Subiendo material',
      loadingText: file.name,
      action: () => this.assignments.addFile(Number(this.assignmentId()), file),
      busy: this.busy,
    });
    if (result) {
      this.toast.success('Material adjuntado', file.name);
      this.loadAssignment();
    }
  }

  protected async addLink(): Promise<void> {
    const url = this.linkUrl.trim();
    if (!url) {
      return;
    }
    const result = await this.alerts.task({
      loadingTitle: 'Agregando enlace',
      action: () => this.assignments.addLink(Number(this.assignmentId()), { url }),
      busy: this.busy,
    });
    if (result) {
      this.linkUrl = '';
      this.toast.success('Enlace agregado');
      this.loadAssignment();
    }
  }

  protected async removeAttachment(attachment: AttachmentResponse): Promise<void> {
    const result = await this.alerts.run({
      title: 'Quitar material',
      text: `Se eliminara "${attachment.label || attachment.file?.originalName || 'el adjunto'}" del trabajo.`,
      confirmText: 'Si, quitar',
      tone: 'danger',
      action: () => this.assignments.removeAttachment(Number(this.assignmentId()), attachment.id),
      successTitle: 'Material eliminado',
      busy: this.busy,
    });
    if (result !== null) {
      this.loadAssignment();
    }
  }

  protected openGrade(item: SubmissionResponse): void {
    this.grading.set(item);
    this.score = item.score ?? null;
    this.feedback = item.feedback ?? '';
    this.returnToStudent = true;
  }

  protected async saveGrade(): Promise<void> {
    const target = this.grading();
    const max = this.assignment()?.maxScore ?? 20;
    if (!target || this.saving()) {
      return;
    }
    if (this.score === null || this.score < 0 || this.score > max) {
      await this.alerts.warning('Nota invalida', `Ingresa una nota entre 0 y ${max}.`);
      return;
    }
    const score = this.score;
    const result = await this.alerts.run({
      title: 'Registrar calificacion',
      text: `${target.studentName}: ${score} / ${max}.` +
        (this.returnToStudent ? ' El alumno sera notificado.' : ''),
      confirmText: 'Si, calificar',
      tone: 'success',
      action: () =>
        this.submissionsService.grade(target.id, {
          score,
          feedback: this.feedback || null,
          returnToStudent: this.returnToStudent,
        }),
      successTitle: 'Nota registrada',
      busy: this.saving,
    });
    if (result) {
      this.grading.set(null);
      this.loadSubmissions();
      this.loadAssignment();
    }
  }

  protected statusOf(item: AssignmentResponse) {
    return ASSIGNMENT_STATUS[item.status];
  }

  protected submissionStatusOf(item: SubmissionResponse) {
    return SUBMISSION_STATUS[item.status];
  }
}
