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
import { StatusBadge } from '../../shared/components/status-badge';
import { SUBMISSION_STATUS } from '../../shared/labels';
import { AttachmentList } from '../../shared/components/attachment-list';
import { Icon } from '../../shared/ui/icon';
import { Spinner } from '../../shared/ui/spinner';
import { QuizRunner } from './quiz-runner';

const MAX_FILE_BYTES = 50 * 1024 * 1024;

@Component({
  selector: 'app-student-assignment-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    StatusBadge,
    AttachmentList,
    QuizRunner,
    Icon,
    Spinner,
    RouterLink,
    FormsModule,
    DatePipe,
  ],
  template: `
    <a
      routerLink="/alumno/trabajos"
      class="group mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-pine-500
        transition hover:text-pine-800"
    >
      <span class="transition-transform duration-300 group-hover:-translate-x-1"><app-icon name="arrow-left" [size]="16" /></span>
      Volver a mis trabajos
    </a>

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando trabajo" /></div>
    } @else if (assignment(); as work) {
      <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div class="space-y-5">
          <section class="card card-pad">
            <p class="text-[11px] font-semibold uppercase tracking-wide text-pine-300">
              {{ work.courseName }} · {{ work.sectionName }}
            </p>
            <h1 class="mt-1.5 text-2xl font-semibold tracking-tight text-pine-900">
              {{ work.title }}
            </h1>
            <div class="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-pine-500">
              <span class="inline-flex items-center gap-1.5">
                <app-icon name="user" [size]="15" />
                {{ work.teacherName }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <app-icon name="clock" [size]="15" />
                Vence {{ work.dueDate | date: 'd MMM y, h:mm a' }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <app-icon name="star" [size]="15" />
                {{ work.maxScore }} puntos
              </span>
            </div>
            @if (work.description) {
              <p class="mt-4 whitespace-pre-line text-sm leading-relaxed text-pine-600">
                {{ work.description }}
              </p>
            }
            @if (work.attachments.length) {
              <div class="mt-5 border-t border-pine-50 pt-4">
                <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-pine-300">
                  Material del docente
                </p>
                <app-attachment-list [attachments]="work.attachments" />
              </div>
            }
          </section>

          @if (work.type === 'QUIZ') {
            <app-quiz-runner [assignmentId]="work.id" [open]="work.openForSubmission" />
          } @else {
            <section class="card">
              <header class="border-b border-pine-100 px-5 py-4">
                <h2 class="text-base font-semibold text-pine-900">Mi entrega</h2>
              </header>
              <div class="card-pad space-y-4">
                @if (submission(); as mine) {
                  <app-attachment-list
                    [attachments]="mine.attachments"
                    [removable]="canEdit()"
                    (removed)="removeAttachment($event)"
                  />

                  @if (canEdit()) {
                    <div class="grid gap-3 sm:grid-cols-2">
                      <label
                        class="group flex cursor-pointer items-center justify-center gap-2 rounded-xl
                          border-2 border-dashed border-pine-200 px-4 py-4 text-sm font-medium
                          text-pine-500 transition hover:border-pine-400 hover:bg-pine-50"
                        [class.pointer-events-none]="busy()"
                        [class.opacity-60]="busy()"
                        data-ripple
                      >
                        <span class="transition-transform duration-300 group-hover:-translate-y-0.5">
                          <app-icon name="upload" [size]="18" />
                        </span>
                        Subir archivo
                        <input type="file" class="hidden" [disabled]="busy()" (change)="uploadFile($event)" />
                      </label>
                      <div class="flex gap-2">
                        <input
                          type="url"
                          class="field-control"
                          placeholder="https://enlace-del-trabajo"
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

                    <div>
                      <label class="field-label" for="note">Comentario para el docente</label>
                      <textarea
                        id="note"
                        rows="3"
                        class="field-control"
                        [(ngModel)]="studentNote"
                        placeholder="Opcional"
                      ></textarea>
                    </div>

                    <p class="text-xs text-pine-400">
                      Formatos permitidos: pdf, word, excel, powerpoint, zip, rar. Maximo 50 MB por
                      archivo.
                    </p>

                    <button
                      type="button"
                      class="btn btn-primary btn-block py-3"
                      [class.is-busy]="busy()"
                      [disabled]="busy()"
                      (click)="submit()"
                    >
                      <app-icon name="send" [size]="16" />
                      <span>{{ mine.status === 'PENDING' ? 'Enviar trabajo' : 'Actualizar entrega' }}</span>
                    </button>
                  } @else {
                    <p
                      class="rounded-xl border border-pine-100 bg-pine-50 px-4 py-3 text-sm
                        text-pine-500"
                    >
                      @if (mine.status === 'GRADED' || mine.status === 'RETURNED') {
                        Tu entrega ya fue calificada, no admite cambios.
                      } @else {
                        El plazo de entrega finalizo.
                      }
                    </p>
                  }
                }
              </div>
            </section>
          }
        </div>

        <aside class="space-y-5">
          @if (submission(); as mine) {
            <section class="card card-pad">
              <p class="text-xs font-semibold uppercase tracking-wide text-pine-300">Estado</p>
              <div class="mt-2">
                <app-status-badge
                  [label]="statusOf(mine).label"
                  [tone]="statusOf(mine).tone"
                />
              </div>

              <dl class="mt-4 space-y-3 border-t border-pine-50 pt-4 text-sm">
                <div class="flex justify-between gap-3">
                  <dt class="text-pine-400">Enviado</dt>
                  <dd class="font-medium text-pine-800">
                    {{ mine.submittedAt ? (mine.submittedAt | date: 'd MMM, h:mm a') : 'Sin enviar' }}
                  </dd>
                </div>
                <div class="flex justify-between gap-3">
                  <dt class="text-pine-400">Nota</dt>
                  <dd class="font-semibold text-pine-900">
                    {{ mine.score !== undefined && mine.score !== null ? mine.score + ' / ' + mine.maxScore : 'Pendiente' }}
                  </dd>
                </div>
                @if (mine.late) {
                  <div class="flex justify-between gap-3">
                    <dt class="text-pine-400">Entrega</dt>
                    <dd class="font-medium text-blush-700">Fuera de plazo</dd>
                  </div>
                }
              </dl>

              @if (mine.feedback) {
                <div class="mt-4 rounded-xl bg-pine-50 px-4 py-3">
                  <p class="text-xs font-semibold uppercase tracking-wide text-pine-400">
                    Retroalimentacion
                  </p>
                  <p class="mt-1.5 text-sm text-pine-700">{{ mine.feedback }}</p>
                </div>
              }
            </section>
          }
        </aside>
      </div>
    }
  `,
})
export class StudentAssignmentDetailPage implements OnInit {
  readonly assignmentId = input.required<string>();

  private readonly assignments = inject(AssignmentsService);
  private readonly submissions = inject(SubmissionsService);
  private readonly toast = inject(ToastService);
  private readonly alerts = inject(AlertsService);

  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly assignment = signal<AssignmentResponse | null>(null);
  protected readonly submission = signal<SubmissionResponse | null>(null);
  protected linkUrl = '';
  protected studentNote = '';

  ngOnInit(): void {
    const id = Number(this.assignmentId());
    this.assignments.get(id).subscribe({
      next: (work) => {
        this.assignment.set(work);
        if (work.type === 'QUIZ') {
          this.loading.set(false);
          return;
        }
        this.loadSubmission(id);
      },
      error: () => this.loading.set(false),
    });
  }

  protected canEdit(): boolean {
    const mine = this.submission();
    const work = this.assignment();
    if (!mine || !work) {
      return false;
    }
    return work.openForSubmission && mine.status !== 'GRADED' && mine.status !== 'RETURNED';
  }

  protected async uploadFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const mine = this.submission();
    input.value = '';
    if (!file || !mine) {
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      await this.alerts.warning('Archivo demasiado grande', 'El limite por archivo es de 50 MB.');
      return;
    }
    const result = await this.alerts.task({
      loadingTitle: 'Subiendo archivo',
      loadingText: file.name,
      action: () => this.submissions.addFile(mine.id, file),
      busy: this.busy,
    });
    if (result) {
      this.toast.success('Archivo adjuntado', file.name);
      this.loadSubmission(Number(this.assignmentId()));
    }
  }

  protected async addLink(): Promise<void> {
    const mine = this.submission();
    const url = this.linkUrl.trim();
    if (!mine || !url) {
      return;
    }
    const result = await this.alerts.task({
      loadingTitle: 'Agregando enlace',
      action: () => this.submissions.addLink(mine.id, { url }),
      busy: this.busy,
    });
    if (result) {
      this.linkUrl = '';
      this.toast.success('Enlace agregado');
      this.loadSubmission(Number(this.assignmentId()));
    }
  }

  protected async removeAttachment(attachment: AttachmentResponse): Promise<void> {
    const mine = this.submission();
    if (!mine) {
      return;
    }
    const result = await this.alerts.run({
      title: 'Quitar adjunto',
      text: `Se eliminara "${attachment.label || attachment.file?.originalName || 'el adjunto'}" de tu entrega.`,
      confirmText: 'Si, quitar',
      tone: 'danger',
      action: () => this.submissions.removeAttachment(mine.id, attachment.id),
      successTitle: 'Adjunto eliminado',
      busy: this.busy,
    });
    if (result) {
      this.loadSubmission(Number(this.assignmentId()));
    }
  }

  protected async submit(): Promise<void> {
    const mine = this.submission();
    if (!mine) {
      return;
    }
    const firstTime = mine.status === 'PENDING';
    const updated = await this.alerts.run({
      title: firstTime ? 'Enviar trabajo' : 'Actualizar entrega',
      text: firstTime
        ? 'Tu docente recibira la entrega con los adjuntos que agregaste.'
        : 'Se notificara al docente que actualizaste tu entrega.',
      confirmText: firstTime ? 'Si, enviar' : 'Si, actualizar',
      action: () => this.submissions.submit(mine.id, { studentNote: this.studentNote || null }),
      successTitle: firstTime ? 'Trabajo enviado' : 'Entrega actualizada',
      successText: 'Tu docente ya puede revisarlo.',
      busy: this.busy,
    });
    if (updated) {
      this.submission.set(updated);
    }
  }

  protected statusOf(item: SubmissionResponse) {
    return SUBMISSION_STATUS[item.status];
  }

  private loadSubmission(assignmentId: number): void {
    this.submissions.mySubmission(assignmentId).subscribe({
      next: (mine) => {
        this.submission.set(mine);
        this.studentNote = mine.studentNote ?? '';
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
