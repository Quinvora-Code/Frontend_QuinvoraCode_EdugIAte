import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AssignmentsService } from '../../core/api/assignments.service';
import { SubmissionsService } from '../../core/api/submissions.service';
import {
  QuizAttemptResponse,
  QuizQuestionResponse,
  QuizResponse,
} from '../../core/models/assignment.models';
import { ToastService } from '../../core/ui/toast.service';
import { errorMessageOf } from '../../core/http/error.interceptor';
import { Icon } from '../../shared/ui/icon';
import { Spinner } from '../../shared/ui/spinner';

@Component({
  selector: 'app-quiz-runner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, Icon, Spinner],
  template: `
    <section class="card">
      <header class="flex flex-wrap items-center justify-between gap-3 border-b border-navy-100 px-5 py-4">
        <div>
          <h2 class="text-base font-semibold text-navy-900">Cuestionario</h2>
          @if (quiz(); as data) {
            <p class="mt-0.5 text-xs text-navy-400">
              {{ data.questions.length }} preguntas · {{ data.totalScore }} puntos
              @if (data.timeLimitMinutes) {
                · {{ data.timeLimitMinutes }} minutos
              }
              · {{ data.attemptsAllowed }} intento(s)
            </p>
          }
        </div>
        @if (attempt(); as current) {
          @if (current.status === 'IN_PROGRESS') {
            <span class="chip bg-sun-100 text-sun-700">
              Intento {{ current.attemptNumber }} en curso
            </span>
          }
        }
      </header>

      <div class="card-pad">
        @if (loading()) {
          <div class="flex justify-center py-10"><app-spinner label="Cargando cuestionario" /></div>
        } @else if (!attempt() || attempt()!.status !== 'IN_PROGRESS') {
          @if (lastResult(); as result) {
            <div class="rounded-xl border border-mint-600/20 bg-mint-100 px-4 py-4">
              <p class="text-sm font-semibold text-navy-900">
                Intento {{ result.attemptNumber }} enviado
              </p>
              <p class="mt-1 text-sm text-navy-600">
                Puntaje obtenido: <strong>{{ result.score }} / {{ result.totalScore }}</strong>
                @if (result.requiresManualReview) {
                  · incluye preguntas abiertas pendientes de revision
                }
              </p>
            </div>
          }
          <div class="mt-4 flex flex-wrap items-center gap-3">
            <p class="text-sm text-navy-500">
              Intentos usados: {{ usedAttempts() }} de {{ quiz()?.attemptsAllowed ?? 1 }}
            </p>
            @if (canStart()) {
              <button
                type="button"
                class="inline-flex items-center gap-2 rounded-xl bg-navy-800 px-4 py-2.5 text-sm
                  font-semibold text-white transition hover:bg-navy-900"
                (click)="start()"
              >
                <app-icon name="send" [size]="16" />
                {{ usedAttempts() === 0 ? 'Comenzar cuestionario' : 'Nuevo intento' }}
              </button>
            }
          </div>
        } @else {
          <form class="space-y-5" (ngSubmit)="submit()">
            @for (question of questions(); track question.id) {
              <fieldset class="rounded-xl border border-navy-100 px-4 py-4">
                <legend class="px-1 text-xs font-semibold uppercase tracking-wide text-navy-300">
                  Pregunta {{ question.ordinal }} · {{ question.score }} pts
                </legend>
                <p class="text-sm font-medium text-navy-800">{{ question.statement }}</p>

                @switch (question.type) {
                  @case ('OPEN_TEXT') {
                    <textarea
                      rows="3"
                      class="field-control mt-3"
                      [ngModel]="textAnswers()[question.id] ?? ''"
                      (ngModelChange)="setText(question.id, $event)"
                      [name]="'q' + question.id"
                      placeholder="Escribe tu respuesta"
                    ></textarea>
                  }
                  @case ('MULTIPLE_CHOICE') {
                    <div class="mt-3 space-y-2">
                      @for (option of question.options; track option.id) {
                        <label
                          class="flex cursor-pointer items-center gap-3 rounded-lg border
                            border-navy-100 px-3 py-2.5 text-sm text-navy-700 transition
                            hover:bg-navy-50"
                        >
                          <input
                            type="checkbox"
                            class="h-4 w-4 accent-navy-700"
                            [checked]="isSelected(question.id, option.id)"
                            (change)="toggleOption(question.id, option.id, true)"
                          />
                          {{ option.text }}
                        </label>
                      }
                    </div>
                  }
                  @default {
                    <div class="mt-3 space-y-2">
                      @for (option of question.options; track option.id) {
                        <label
                          class="flex cursor-pointer items-center gap-3 rounded-lg border
                            border-navy-100 px-3 py-2.5 text-sm text-navy-700 transition
                            hover:bg-navy-50"
                        >
                          <input
                            type="radio"
                            class="h-4 w-4 accent-navy-700"
                            [name]="'question-' + question.id"
                            [checked]="isSelected(question.id, option.id)"
                            (change)="toggleOption(question.id, option.id, false)"
                          />
                          {{ option.text }}
                        </label>
                      }
                    </div>
                  }
                }
              </fieldset>
            }

            <div class="flex justify-end">
              <button
                type="submit"
                class="inline-flex items-center gap-2 rounded-xl bg-navy-800 px-5 py-2.5 text-sm
                  font-semibold text-white transition hover:bg-navy-900
                  disabled:cursor-not-allowed disabled:opacity-60"
                [disabled]="sending()"
              >
                @if (sending()) {
                  <app-spinner [size]="16" />
                }
                Enviar respuestas
              </button>
            </div>
          </form>
        }
      </div>
    </section>
  `,
})
export class QuizRunner implements OnInit {
  readonly assignmentId = input.required<number>();
  readonly open = input(true);

  private readonly assignments = inject(AssignmentsService);
  private readonly submissions = inject(SubmissionsService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly sending = signal(false);
  protected readonly quiz = signal<QuizResponse | null>(null);
  protected readonly attempt = signal<QuizAttemptResponse | null>(null);
  protected readonly lastResult = signal<QuizAttemptResponse | null>(null);
  protected readonly usedAttempts = signal(0);
  protected readonly questions = signal<QuizQuestionResponse[]>([]);
  protected readonly selected = signal<Record<number, number[]>>({});
  protected readonly textAnswers = signal<Record<number, string>>({});

  ngOnInit(): void {
    this.assignments.quizPreview(this.assignmentId()).subscribe({
      next: (quiz) => {
        this.quiz.set(quiz);
        this.questions.set(quiz.questions);
        this.loadAttempts();
      },
      error: () => this.loading.set(false),
    });
  }

  protected canStart(): boolean {
    const quiz = this.quiz();
    return !!quiz && this.open() && this.usedAttempts() < quiz.attemptsAllowed;
  }

  protected start(): void {
    this.submissions.startAttempt(this.assignmentId()).subscribe({
      next: (attempt) => {
        this.attempt.set(attempt);
        this.selected.set({});
        this.textAnswers.set({});
      },
      error: (error: unknown) => this.toast.error(errorMessageOf(error)),
    });
  }

  protected isSelected(questionId: number, optionId: number): boolean {
    return (this.selected()[questionId] ?? []).includes(optionId);
  }

  protected toggleOption(questionId: number, optionId: number, multiple: boolean): void {
    this.selected.update((current) => {
      const existing = current[questionId] ?? [];
      if (!multiple) {
        return { ...current, [questionId]: [optionId] };
      }
      const next = existing.includes(optionId)
        ? existing.filter((id) => id !== optionId)
        : [...existing, optionId];
      return { ...current, [questionId]: next };
    });
  }

  protected setText(questionId: number, value: string): void {
    this.textAnswers.update((current) => ({ ...current, [questionId]: value }));
  }

  protected submit(): void {
    const attempt = this.attempt();
    if (!attempt || this.sending()) {
      return;
    }

    const answers = this.questions().map((question) => ({
      questionId: question.id,
      answerText: question.type === 'OPEN_TEXT' ? (this.textAnswers()[question.id] ?? '') : null,
      selectedOptionIds: question.type === 'OPEN_TEXT' ? [] : (this.selected()[question.id] ?? []),
    }));

    this.sending.set(true);
    this.submissions.submitAttempt(attempt.id, { answers }).subscribe({
      next: (result) => {
        this.sending.set(false);
        this.attempt.set(result);
        this.lastResult.set(result);
        this.usedAttempts.update((value) => value + 1);
        this.toast.success('Cuestionario enviado', `Puntaje: ${result.score} / ${result.totalScore}`);
      },
      error: (error: unknown) => {
        this.sending.set(false);
        this.toast.error(errorMessageOf(error));
      },
    });
  }

  private loadAttempts(): void {
    this.submissions.myAttempts(this.assignmentId()).subscribe({
      next: (attempts) => {
        this.usedAttempts.set(attempts.filter((item) => item.status !== 'IN_PROGRESS').length);
        const inProgress = attempts.find((item) => item.status === 'IN_PROGRESS');
        const submitted = [...attempts].reverse().find((item) => item.status === 'SUBMITTED');
        this.attempt.set(inProgress ?? null);
        this.lastResult.set(submitted ?? null);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
