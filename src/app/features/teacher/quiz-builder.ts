import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AssignmentsService } from '../../core/api/assignments.service';
import { QuestionType, QuizRequest } from '../../core/models/assignment.models';
import { AlertsService } from '../../core/ui/alerts.service';
import { Icon } from '../../shared/ui/icon';
import { Spinner } from '../../shared/ui/spinner';

interface DraftOption {
  ordinal: number;
  text: string;
  correct: boolean;
}

interface DraftQuestion {
  ordinal: number;
  statement: string;
  type: QuestionType;
  score: number;
  required: boolean;
  options: DraftOption[];
}

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'SINGLE_CHOICE', label: 'Alternativa unica' },
  { value: 'MULTIPLE_CHOICE', label: 'Alternativa multiple' },
  { value: 'TRUE_FALSE', label: 'Verdadero o falso' },
  { value: 'OPEN_TEXT', label: 'Respuesta abierta' },
];

@Component({
  selector: 'app-quiz-builder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, Icon, Spinner],
  template: `
    <section class="card">
      <header class="flex flex-wrap items-center justify-between gap-3 border-b border-navy-100 px-5 py-4">
        <div>
          <h2 class="text-base font-semibold text-navy-900">Cuestionario</h2>
          <p class="mt-0.5 text-xs text-navy-400">
            {{ questions().length }} preguntas · {{ totalScore() }} puntos en total
          </p>
        </div>
        <div class="flex gap-2">
          <button
            type="button"
            class="btn btn-secondary px-3"
            (click)="addQuestion()"
          >
            <app-icon name="plus" [size]="16" />
            Pregunta
          </button>
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="saving() || !questions().length"
            (click)="save()"
            [class.is-busy]="saving()"
          >
            Guardar cuestionario
          </button>
        </div>
      </header>

      @if (loading()) {
        <div class="flex justify-center py-12"><app-spinner label="Cargando cuestionario" /></div>
      } @else {
        <div class="card-pad space-y-5">
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label class="field-label" for="timeLimit">Tiempo limite (min)</label>
              <input
                id="timeLimit"
                type="number"
                min="1"
                max="480"
                class="field-control"
                [(ngModel)]="timeLimitMinutes"
                placeholder="Sin limite"
              />
            </div>
            <div>
              <label class="field-label" for="attempts">Intentos permitidos</label>
              <input
                id="attempts"
                type="number"
                min="1"
                max="10"
                class="field-control"
                [(ngModel)]="attemptsAllowed"
              />
            </div>
            <label
              class="flex items-center gap-3 self-end rounded-xl border border-navy-100 px-3 py-2.5
                text-sm font-medium text-navy-700"
            >
              <input type="checkbox" class="h-4 w-4 accent-navy-700" [(ngModel)]="shuffleQuestions" />
              Mezclar preguntas
            </label>
            <label
              class="flex items-center gap-3 self-end rounded-xl border border-navy-100 px-3 py-2.5
                text-sm font-medium text-navy-700"
            >
              <input
                type="checkbox"
                class="h-4 w-4 accent-navy-700"
                [(ngModel)]="showResultsImmediately"
              />
              Mostrar resultado
            </label>
          </div>

          @for (question of questions(); track question.ordinal) {
            <fieldset
              class="rounded-xl border border-navy-100 p-4 transition duration-300 hover:border-navy-200 hover:shadow-[0_10px_24px_-20px_rgba(16,31,66,0.5)]"
              animate.enter="enter-pop"
              animate.leave="leave-collapse"
            >
              <div class="flex items-start justify-between gap-3">
                <span class="chip bg-navy-50 text-navy-500">Pregunta {{ question.ordinal }}</span>
                <button
                  type="button"
                  class="btn-icon btn-icon-danger"
                  (click)="removeQuestion(question.ordinal)"
                  aria-label="Eliminar pregunta"
                >
                  <app-icon name="trash" [size]="16" />
                </button>
              </div>

              <div class="mt-3">
                <label class="field-label">Enunciado</label>
                <textarea
                  rows="2"
                  class="field-control"
                  [ngModel]="question.statement"
                  (ngModelChange)="updateQuestion(question.ordinal, { statement: $event })"
                  [name]="'statement' + question.ordinal"
                ></textarea>
              </div>

              <div class="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label class="field-label">Tipo</label>
                  <select
                    class="field-control"
                    [ngModel]="question.type"
                    (ngModelChange)="changeType(question.ordinal, $event)"
                    [name]="'type' + question.ordinal"
                  >
                    @for (option of questionTypes; track option.value) {
                      <option [ngValue]="option.value">{{ option.label }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="field-label">Puntaje</label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    class="field-control"
                    [ngModel]="question.score"
                    (ngModelChange)="updateQuestion(question.ordinal, { score: $event })"
                    [name]="'score' + question.ordinal"
                  />
                </div>
              </div>

              @if (question.type !== 'OPEN_TEXT') {
                <div class="mt-4 space-y-2">
                  <p class="text-xs font-semibold uppercase tracking-wide text-navy-300">
                    Alternativas · marca la correcta
                  </p>
                  @for (option of question.options; track option.ordinal) {
                    <div class="flex items-center gap-2">
                      <input
                        [type]="question.type === 'MULTIPLE_CHOICE' ? 'checkbox' : 'radio'"
                        class="h-4 w-4 accent-navy-700"
                        [name]="'correct' + question.ordinal"
                        [checked]="option.correct"
                        (change)="markCorrect(question.ordinal, option.ordinal)"
                      />
                      <input
                        type="text"
                        class="field-control h-9 py-1 text-sm"
                        [ngModel]="option.text"
                        (ngModelChange)="updateOption(question.ordinal, option.ordinal, $event)"
                        [name]="'option' + question.ordinal + '-' + option.ordinal"
                        placeholder="Texto de la alternativa"
                      />
                      @if (question.type !== 'TRUE_FALSE') {
                        <button
                          type="button"
                          class="btn-icon btn-icon-danger shrink-0"
                          (click)="removeOption(question.ordinal, option.ordinal)"
                          aria-label="Eliminar alternativa"
                        >
                          <app-icon name="x" [size]="15" />
                        </button>
                      }
                    </div>
                  }
                  @if (question.type !== 'TRUE_FALSE') {
                    <button
                      type="button"
                      class="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-500
                        transition hover:text-navy-800"
                      (click)="addOption(question.ordinal)"
                    >
                      <app-icon name="plus" [size]="14" />
                      Agregar alternativa
                    </button>
                  }
                </div>
              }
            </fieldset>
          } @empty {
            <p
              class="rounded-xl border border-dashed border-navy-200 px-4 py-10 text-center text-sm
                text-navy-300"
            >
              Agrega la primera pregunta del cuestionario
            </p>
          }
        </div>
      }
    </section>
  `,
})
export class QuizBuilder implements OnInit {
  readonly assignmentId = input.required<number>();

  private readonly service = inject(AssignmentsService);
  private readonly alerts = inject(AlertsService);

  protected readonly questionTypes = QUESTION_TYPES;
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly questions = signal<DraftQuestion[]>([]);

  protected timeLimitMinutes: number | null = null;
  protected attemptsAllowed = 1;
  protected shuffleQuestions = false;
  protected showResultsImmediately = true;

  ngOnInit(): void {
    this.service.quiz(this.assignmentId()).subscribe({
      next: (quiz) => {
        this.timeLimitMinutes = quiz.timeLimitMinutes ?? null;
        this.attemptsAllowed = quiz.attemptsAllowed;
        this.shuffleQuestions = quiz.shuffleQuestions;
        this.showResultsImmediately = quiz.showResultsImmediately;
        this.questions.set(
          quiz.questions.map((question) => ({
            ordinal: question.ordinal,
            statement: question.statement,
            type: question.type,
            score: question.score,
            required: question.required,
            options: question.options.map((option) => ({
              ordinal: option.ordinal,
              text: option.text,
              correct: option.correct ?? false,
            })),
          })),
        );
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected totalScore(): number {
    return this.questions().reduce((total, question) => total + Number(question.score || 0), 0);
  }

  protected addQuestion(): void {
    this.questions.update((items) => [
      ...items,
      {
        ordinal: items.length + 1,
        statement: '',
        type: 'SINGLE_CHOICE',
        score: 2,
        required: true,
        options: [
          { ordinal: 1, text: '', correct: true },
          { ordinal: 2, text: '', correct: false },
        ],
      },
    ]);
  }

  protected async removeQuestion(ordinal: number): Promise<void> {
    const question = this.questions().find((item) => item.ordinal === ordinal);
    if (question?.statement.trim()) {
      const confirmed = await this.alerts.confirm({
        title: `Quitar pregunta ${ordinal}`,
        text: 'La pregunta y sus opciones se eliminaran del cuestionario.',
        confirmText: 'Si, quitar',
        tone: 'danger',
      });
      if (!confirmed) {
        return;
      }
    }
    this.questions.update((items) =>
      items
        .filter((question) => question.ordinal !== ordinal)
        .map((question, index) => ({ ...question, ordinal: index + 1 })),
    );
  }

  protected updateQuestion(ordinal: number, changes: Partial<DraftQuestion>): void {
    this.questions.update((items) =>
      items.map((question) => (question.ordinal === ordinal ? { ...question, ...changes } : question)),
    );
  }

  protected changeType(ordinal: number, type: QuestionType): void {
    this.questions.update((items) =>
      items.map((question) => {
        if (question.ordinal !== ordinal) {
          return question;
        }
        if (type === 'OPEN_TEXT') {
          return { ...question, type, options: [] };
        }
        if (type === 'TRUE_FALSE') {
          return {
            ...question,
            type,
            options: [
              { ordinal: 1, text: 'Verdadero', correct: true },
              { ordinal: 2, text: 'Falso', correct: false },
            ],
          };
        }
        const options = question.options.length
          ? question.options
          : [
              { ordinal: 1, text: '', correct: true },
              { ordinal: 2, text: '', correct: false },
            ];
        return { ...question, type, options };
      }),
    );
  }

  protected addOption(questionOrdinal: number): void {
    this.questions.update((items) =>
      items.map((question) =>
        question.ordinal === questionOrdinal
          ? {
              ...question,
              options: [
                ...question.options,
                { ordinal: question.options.length + 1, text: '', correct: false },
              ],
            }
          : question,
      ),
    );
  }

  protected removeOption(questionOrdinal: number, optionOrdinal: number): void {
    this.questions.update((items) =>
      items.map((question) =>
        question.ordinal === questionOrdinal
          ? {
              ...question,
              options: question.options
                .filter((option) => option.ordinal !== optionOrdinal)
                .map((option, index) => ({ ...option, ordinal: index + 1 })),
            }
          : question,
      ),
    );
  }

  protected updateOption(questionOrdinal: number, optionOrdinal: number, text: string): void {
    this.questions.update((items) =>
      items.map((question) =>
        question.ordinal === questionOrdinal
          ? {
              ...question,
              options: question.options.map((option) =>
                option.ordinal === optionOrdinal ? { ...option, text } : option,
              ),
            }
          : question,
      ),
    );
  }

  protected markCorrect(questionOrdinal: number, optionOrdinal: number): void {
    this.questions.update((items) =>
      items.map((question) => {
        if (question.ordinal !== questionOrdinal) {
          return question;
        }
        const multiple = question.type === 'MULTIPLE_CHOICE';
        return {
          ...question,
          options: question.options.map((option) => {
            if (option.ordinal !== optionOrdinal) {
              return multiple ? option : { ...option, correct: false };
            }
            return { ...option, correct: multiple ? !option.correct : true };
          }),
        };
      }),
    );
  }

  protected async save(): Promise<void> {
    if (this.saving()) {
      return;
    }
    const problem = this.validate();
    if (problem) {
      await this.alerts.warning('Revisa el cuestionario', problem);
      return;
    }

    const payload: QuizRequest = {
      timeLimitMinutes: this.timeLimitMinutes || null,
      attemptsAllowed: this.attemptsAllowed,
      shuffleQuestions: this.shuffleQuestions,
      shuffleOptions: false,
      showResultsImmediately: this.showResultsImmediately,
      questions: this.questions().map((question) => ({
        ordinal: question.ordinal,
        statement: question.statement,
        type: question.type,
        score: question.score,
        required: question.required,
        options:
          question.type === 'OPEN_TEXT'
            ? []
            : question.options.map((option) => ({
                ordinal: option.ordinal,
                text: option.text,
                correct: option.correct,
              })),
      })),
    };

    await this.alerts.run({
      title: 'Guardar cuestionario',
      text: `${payload.questions.length} pregunta(s) por un total de ${this.totalScore()} puntos.`,
      confirmText: 'Si, guardar',
      action: () => this.service.saveQuiz(this.assignmentId(), payload),
      successTitle: 'Cuestionario guardado',
      busy: this.saving,
    });
  }

  private validate(): string | null {
    const questions = this.questions();
    if (!questions.length) {
      return 'Agrega al menos una pregunta.';
    }
    for (const question of questions) {
      if (!question.statement.trim()) {
        return `La pregunta ${question.ordinal} no tiene enunciado.`;
      }
      if (question.type !== 'OPEN_TEXT') {
        if (question.options.some((option) => !option.text.trim())) {
          return `La pregunta ${question.ordinal} tiene opciones vacias.`;
        }
        if (!question.options.some((option) => option.correct)) {
          return `Marca la respuesta correcta de la pregunta ${question.ordinal}.`;
        }
      }
    }
    return null;
  }
}
