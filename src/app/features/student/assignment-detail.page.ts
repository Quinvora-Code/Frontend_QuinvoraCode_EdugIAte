import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AssignmentsService } from '../../core/api/assignments.service';
import { SubmissionsService } from '../../core/api/submissions.service';
import { errorMessageOf } from '../../core/http/error.interceptor';
import {
  AssignmentResponse,
  AttachmentResponse,
  SubmissionResponse,
} from '../../core/models/assignment.models';
import { ToastService } from '../../core/ui/toast.service';
import { StatusBadge } from '../../shared/components/status-badge';
import { SUBMISSION_STATUS } from '../../shared/labels';
import { AttachmentList } from '../../shared/components/attachment-list';
import { Icon } from '../../shared/ui/icon';
import { Spinner } from '../../shared/ui/spinner';
import { QuizRunner } from './quiz-runner';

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
      class="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-navy-500
        transition hover:text-navy-800"
    >
      <app-icon name="arrow-left" [size]="16" />
      Volver a mis trabajos
    </a>

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando trabajo" /></div>
    } @else if (assignment(); as work) {
      <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div class="space-y-5">
          <section class="card card-pad">
            <p class="text-[11px] font-semibold uppercase tracking-wide text-navy-300">
              {{ work.courseName }} · {{ work.sectionName }}
            </p>
            <h1 class="mt-1.5 text-2xl font-semibold tracking-tight text-navy-900">
              {{ work.title }}
            </h1>
            <div class="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-navy-500">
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
              <p class="mt-4 whitespace-pre-line text-sm leading-relaxed text-navy-600">
                {{ work.description }}
              </p>
            }
            @if (work.attachments.length) {
              <div class="mt-5 border-t border-navy-50 pt-4">
                <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-navy-300">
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
              <header class="border-b border-navy-100 px-5 py-4">
                <h2 class="text-base font-semibold text-navy-900">Mi entrega</h2>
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
                        class="flex cursor-pointer items-center justify-center gap-2 rounded-xl
                          border-2 border-dashed border-navy-200 px-4 py-4 text-sm font-medium
                          text-navy-500 transition hover:border-navy-400 hover:bg-navy-50"
                      >
                        <app-icon name="upload" [size]="18" />
                        Subir archivo
                        <input type="file" class="hidden" (change)="uploadFile($event)" />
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
                          class="shrink-0 rounded-xl border border-navy-200 px-3 text-navy-600
                            transition hover:bg-navy-50"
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

                    <p class="text-xs text-navy-400">
                      Formatos permitidos: pdf, word, excel, powerpoint, zip, rar. Maximo 50 MB por
                      archivo.
                    </p>

                    <button
                      type="button"
                      class="inline-flex w-full items-center justify-center gap-2 rounded-xl
                        bg-navy-800 px-4 py-3 text-sm font-semibold text-white transition
                        hover:bg-navy-900 disabled:cursor-not-allowed disabled:opacity-60"
                      [disabled]="sending()"
                      (click)="submit()"
                    >
                      @if (sending()) {
                        <app-spinner [size]="16" />
                      }
                      {{ mine.status === 'PENDING' ? 'Enviar trabajo' : 'Actualizar entrega' }}
                    </button>
                  } @else {
                    <p
                      class="rounded-xl border border-navy-100 bg-navy-50 px-4 py-3 text-sm
                        text-navy-500"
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
              <p class="text-xs font-semibold uppercase tracking-wide text-navy-300">Estado</p>
              <div class="mt-2">
                <app-status-badge
                  [label]="statusOf(mine).label"
                  [tone]="statusOf(mine).tone"
                />
              </div>

              <dl class="mt-4 space-y-3 border-t border-navy-50 pt-4 text-sm">
                <div class="flex justify-between gap-3">
                  <dt class="text-navy-400">Enviado</dt>
                  <dd class="font-medium text-navy-800">
                    {{ mine.submittedAt ? (mine.submittedAt | date: 'd MMM, h:mm a') : 'Sin enviar' }}
                  </dd>
                </div>
                <div class="flex justify-between gap-3">
                  <dt class="text-navy-400">Nota</dt>
                  <dd class="font-semibold text-navy-900">
                    {{ mine.score !== undefined && mine.score !== null ? mine.score + ' / ' + mine.maxScore : 'Pendiente' }}
                  </dd>
                </div>
                @if (mine.late) {
                  <div class="flex justify-between gap-3">
                    <dt class="text-navy-400">Entrega</dt>
                    <dd class="font-medium text-blush-700">Fuera de plazo</dd>
                  </div>
                }
              </dl>

              @if (mine.feedback) {
                <div class="mt-4 rounded-xl bg-navy-50 px-4 py-3">
                  <p class="text-xs font-semibold uppercase tracking-wide text-navy-400">
                    Retroalimentacion
                  </p>
                  <p class="mt-1.5 text-sm text-navy-700">{{ mine.feedback }}</p>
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

  protected readonly loading = signal(true);
  protected readonly sending = signal(false);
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

  protected uploadFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const mine = this.submission();
    if (!file || !mine) {
      return;
    }
    this.submissions.addFile(mine.id, file).subscribe({
      next: () => {
        input.value = '';
        this.toast.success('Archivo adjuntado');
        this.loadSubmission(Number(this.assignmentId()));
      },
      error: () => {
        input.value = '';
      },
    });
  }

  protected addLink(): void {
    const mine = this.submission();
    if (!mine || !this.linkUrl.trim()) {
      return;
    }
    this.submissions.addLink(mine.id, { url: this.linkUrl.trim() }).subscribe({
      next: () => {
        this.linkUrl = '';
        this.toast.success('Enlace agregado');
        this.loadSubmission(Number(this.assignmentId()));
      },
    });
  }

  protected removeAttachment(attachment: AttachmentResponse): void {
    const mine = this.submission();
    if (!mine) {
      return;
    }
    this.submissions.removeAttachment(mine.id, attachment.id).subscribe({
      next: () => {
        this.toast.success('Adjunto eliminado');
        this.loadSubmission(Number(this.assignmentId()));
      },
    });
  }

  protected submit(): void {
    const mine = this.submission();
    if (!mine || this.sending()) {
      return;
    }
    this.sending.set(true);
    this.submissions.submit(mine.id, { studentNote: this.studentNote || null }).subscribe({
      next: (updated) => {
        this.sending.set(false);
        this.submission.set(updated);
        this.toast.success('Trabajo enviado', 'Tu docente recibira la entrega');
      },
      error: (error: unknown) => {
        this.sending.set(false);
        this.toast.error(errorMessageOf(error));
      },
    });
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
