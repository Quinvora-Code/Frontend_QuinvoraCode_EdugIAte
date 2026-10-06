import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal,
  DestroyRef,
  effect,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { concat, toArray } from 'rxjs';
import { AcademicService } from '../../core/api/academic.service';
import { AssignmentsService } from '../../core/api/assignments.service';
import { CourseAssignmentResponse } from '../../core/models/academic.models';
import {
  AssignmentResponse,
  AssignmentStatus,
  AssignmentType,
} from '../../core/models/assignment.models';
import { PageResponse, emptyPage } from '../../core/models/api.models';
import { AssistantFormsService } from '../../core/assistant/assistant-forms.service';
import { AlertsService } from '../../core/ui/alerts.service';
import { ToastService } from '../../core/ui/toast.service';
import { fromLocalInput, nowInput, plusDaysInput, toLocalInput } from '../../core/utils/datetime';
import { AttachmentList } from '../../shared/components/attachment-list';
import { StatusBadge } from '../../shared/components/status-badge';
import { ASSIGNMENT_STATUS } from '../../shared/labels';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Modal } from '../../shared/ui/modal';
import { PageHeader } from '../../shared/ui/page-header';
import { Paginator } from '../../shared/ui/paginator';
import { Spinner } from '../../shared/ui/spinner';

const TYPES: { value: AssignmentType; label: string }[] = [
  { value: 'FILE_UPLOAD', label: 'Entrega de archivo o enlace' },
  { value: 'QUIZ', label: 'Cuestionario en linea' },
  { value: 'LINK', label: 'Solo enlace' },
  { value: 'MIXED', label: 'Mixto' },
];

const MAX_FILE_BYTES = 50 * 1024 * 1024;

const DOCUMENT_ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.txt,.csv,.zip,.rar,.7z';

const STATUS_FILTERS: { value: AssignmentStatus | null; label: string }[] = [
  { value: null, label: 'Todos los estados' },
  { value: 'DRAFT', label: 'Borradores' },
  { value: 'PUBLISHED', label: 'Publicados' },
  { value: 'CLOSED', label: 'Cerrados' },
];

@Component({
  selector: 'app-teacher-assignments-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    Paginator,
    StatusBadge,
    AttachmentList,
    Modal,
    Icon,
    Spinner,
    EmptyState,
    RouterLink,
    FormsModule,
    ReactiveFormsModule,
    DatePipe,
  ],
  template: `
    <app-page-header title="Trabajos" subtitle="Crea, publica y califica los trabajos de tus cursos">
      <select class="field-control w-auto min-w-52" [(ngModel)]="courseFilter" (ngModelChange)="load(0)">
        <option [ngValue]="null">Todos mis cursos</option>
        @for (course of courses(); track course.id) {
          <option [ngValue]="course.id">{{ course.courseName }} · {{ course.sectionName }}</option>
        }
      </select>
      <select class="field-control w-auto min-w-44" [(ngModel)]="statusFilter" (ngModelChange)="load(0)">
        @for (option of statusFilters; track option.label) {
          <option [ngValue]="option.value">{{ option.label }}</option>
        }
      </select>
      <button
        type="button"
        class="btn btn-primary"
        (click)="openCreate()"
      >
        <app-icon name="plus" [size]="16" />
        Nuevo trabajo
      </button>
    </app-page-header>

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando trabajos" /></div>
    } @else if (page().content.length) {
      <section class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>Trabajo</th>
                <th>Curso / salon</th>
                <th>Entrega</th>
                <th>Avance</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (item of page().content; track item.id) {
                <tr>
                  <td>
                    <a
                      [routerLink]="['/docente/trabajos', item.id]"
                      class="font-semibold text-pine-900 hover:underline"
                    >
                      {{ item.title }}
                    </a>
                    <p class="text-xs text-pine-400">
                      {{ item.type === 'QUIZ' ? 'Cuestionario' : 'Archivo o enlace' }} ·
                      {{ item.maxScore }} pts
                    </p>
                  </td>
                  <td>
                    <p class="text-sm">{{ item.courseName }}</p>
                    <p class="text-xs text-pine-400">{{ item.sectionName }}</p>
                  </td>
                  <td class="whitespace-nowrap text-sm">
                    {{ item.dueDate | date: 'd MMM, h:mm a' }}
                  </td>
                  <td>
                    @if (item.stats) {
                      <p class="text-sm font-medium text-pine-800">
                        {{ item.stats.submitted }}/{{ item.stats.totalStudents }} entregados
                      </p>
                      <p class="text-xs text-pine-400">{{ item.stats.graded }} calificados</p>
                    } @else {
                      <span class="text-pine-300">-</span>
                    }
                  </td>
                  <td>
                    <app-status-badge [label]="statusOf(item).label" [tone]="statusOf(item).tone" />
                  </td>
                  <td>
                    <div class="flex justify-end gap-1">
                      @if (item.status === 'DRAFT') {
                        <button
                          type="button"
                          class="btn-icon btn-icon-success"
                          title="Publicar"
                          [disabled]="acting()"
                          (click)="publish(item)"
                        >
                          <app-icon name="send" [size]="16" />
                        </button>
                      }
                      @if (item.status === 'PUBLISHED') {
                        <button
                          type="button"
                          class="btn-icon btn-icon-warning"
                          title="Cerrar entregas"
                          [disabled]="acting()"
                          (click)="close(item)"
                        >
                          <app-icon name="lock" [size]="16" />
                        </button>
                      }
                      <button
                        type="button"
                        class="btn-icon"
                        title="Editar"
                        (click)="openEdit(item)"
                      >
                        <app-icon name="pencil" [size]="16" />
                      </button>
                      <a
                        [routerLink]="['/docente/trabajos', item.id]"
                        class="btn-icon"
                        title="Ver entregas"
                      >
                        <app-icon name="eye" [size]="16" />
                      </a>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-paginator
          [page]="page().page"
          [size]="page().size"
          [totalElements]="page().totalElements"
          [totalPages]="page().totalPages"
          [first]="page().first"
          [last]="page().last"
          (pageChange)="load($event)"
        />
      </section>
    } @else {
      <div class="card">
        <app-empty-state
          icon="folder"
          title="Sin trabajos"
          description="Crea tu primer trabajo para este curso."
        />
      </div>
    }

    @if (formOpen()) {
      <app-modal
        [title]="editing() ? 'Editar trabajo' : 'Nuevo trabajo'"
        subtitle="Los alumnos lo veran al publicarlo"
        widthClass="sm:max-w-2xl"
        (closed)="formOpen.set(false)"
      >
        <form [formGroup]="form" class="space-y-4">
          <div>
            <label class="field-label" for="courseAssignmentId">Curso y salon</label>
            <select id="courseAssignmentId" class="field-control" formControlName="courseAssignmentId">
              @for (course of courses(); track course.id) {
                <option [ngValue]="course.id">
                  {{ course.courseName }} · {{ course.sectionName }}
                </option>
              }
            </select>
          </div>

          <div>
            <label class="field-label" for="title">Titulo</label>
            <input id="title" type="text" class="field-control" formControlName="title" />
          </div>

          <div>
            <label class="field-label" for="description">Indicaciones</label>
            <textarea
              id="description"
              rows="3"
              class="field-control"
              formControlName="description"
            ></textarea>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="field-label" for="type">Tipo de trabajo</label>
              <select id="type" class="field-control" formControlName="type">
                @for (option of types; track option.value) {
                  <option [ngValue]="option.value">{{ option.label }}</option>
                }
              </select>
            </div>
            <div>
              <label class="field-label" for="maxScore">Nota maxima</label>
              <input
                id="maxScore"
                type="number"
                min="1"
                max="100"
                class="field-control"
                formControlName="maxScore"
              />
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="field-label" for="startDate">Inicio</label>
              <input
                id="startDate"
                type="datetime-local"
                class="field-control"
                formControlName="startDate"
              />
            </div>
            <div>
              <label class="field-label" for="dueDate">Fecha de entrega</label>
              <input
                id="dueDate"
                type="datetime-local"
                class="field-control"
                formControlName="dueDate"
              />
            </div>
          </div>

          <div class="rounded-xl border border-pine-100 px-4 py-3">
            <label class="flex items-center gap-3 text-sm font-medium text-pine-700">
              <input type="checkbox" class="h-4 w-4 accent-pine-700" formControlName="allowLate" />
              Permitir entregas fuera de plazo
            </label>
            @if (form.controls.allowLate.value) {
              <div class="mt-3">
                <label class="field-label" for="latePenaltyPercent">
                  Penalidad por entrega tardia (%)
                </label>
                <input
                  id="latePenaltyPercent"
                  type="number"
                  min="0"
                  max="100"
                  class="field-control"
                  formControlName="latePenaltyPercent"
                />
              </div>
            }
          </div>

          <div>
            <p class="field-label">Material del trabajo</p>
            <p class="mb-2 text-xs text-pine-400">
              Sube las indicaciones, el examen o la rubrica. Los PDF se pueden ver sin descargarlos.
            </p>

            @if (editing(); as current) {
              @if (current.attachments.length) {
                <div class="mb-3">
                  <app-attachment-list [attachments]="current.attachments" />
                </div>
              }
            }

            @if (pendingFiles().length) {
              <ul class="mb-3 space-y-2">
                @for (file of pendingFiles(); track $index) {
                  <li
                    class="flex items-center gap-3 rounded-xl border border-dashed border-pine-200
                      px-3.5 py-2.5 text-sm"
                    animate.enter="enter-fade"
                  >
                    <span class="rounded-lg bg-pine-50 p-1.5 text-pine-500">
                      <app-icon name="file-text" [size]="16" />
                    </span>
                    <div class="min-w-0 flex-1">
                      <p class="truncate font-medium text-pine-800">{{ file.name }}</p>
                      <p class="text-xs text-pine-400">{{ sizeLabel(file.size) }} · se subira al guardar</p>
                    </div>
                    <button
                      type="button"
                      class="btn-icon btn-icon-danger"
                      (click)="removePending($index)"
                      aria-label="Quitar archivo"
                    >
                      <app-icon name="x" [size]="16" />
                    </button>
                  </li>
                }
              </ul>
            }

            <label
              class="group flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2
                border-dashed border-pine-200 px-4 py-3 text-sm font-medium text-pine-500
                transition hover:border-pine-400 hover:bg-pine-50"
              [class.pointer-events-none]="saving()"
              [class.opacity-60]="saving()"
            >
              <span class="transition-transform duration-300 group-hover:-translate-y-0.5">
                <app-icon name="upload" [size]="18" />
              </span>
              Adjuntar PDF u otro documento
              <input
                type="file"
                class="hidden"
                multiple
                [accept]="documentAccept"
                [disabled]="saving()"
                (change)="queueFiles($event)"
              />
            </label>
          </div>
        </form>

        <div modalFooter class="flex gap-2">
          <button
            type="button"
            class="btn btn-secondary"
            (click)="formOpen.set(false)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="saving()"
            (click)="save()"
            [class.is-busy]="saving()"
          >
            Guardar
          </button>
        </div>
      </app-modal>
    }
  `,
})
export class TeacherAssignmentsPage implements OnInit {
  private readonly assignments = inject(AssignmentsService);
  private readonly assistantForms = inject(AssistantFormsService);
  private readonly academic = inject(AcademicService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly alerts = inject(AlertsService);
  private readonly toast = inject(ToastService);

  protected readonly types = TYPES;
  protected readonly documentAccept = DOCUMENT_ACCEPT;
  protected readonly statusFilters = STATUS_FILTERS;

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly acting = signal(false);
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<AssignmentResponse | null>(null);
  protected readonly page = signal<PageResponse<AssignmentResponse>>(emptyPage());
  protected readonly courses = signal<CourseAssignmentResponse[]>([]);
  protected readonly pendingFiles = signal<File[]>([]);

  private soltarAsistente: (() => void) | null = null;

  protected courseFilter: number | null = null;
  protected statusFilter: AssignmentStatus | null = null;

  protected readonly form = this.formBuilder.nonNullable.group({
    courseAssignmentId: [0, [Validators.required]],
    title: ['', [Validators.required, Validators.maxLength(160)]],
    description: [''],
    type: ['FILE_UPLOAD' as AssignmentType, [Validators.required]],
    maxScore: [20, [Validators.required, Validators.min(1)]],
    startDate: [nowInput(), [Validators.required]],
    dueDate: [plusDaysInput(7), [Validators.required]],
    allowLate: [false],
    latePenaltyPercent: [0],
  });

  constructor() {
    // Mientras el formulario este abierto, Coxi puede redactar el titulo y las instrucciones.
    effect(() => (this.formOpen() ? this.ofrecerFormularioAlAsistente() : this.quitarFormularioDelAsistente()));
    inject(DestroyRef).onDestroy(() => this.quitarFormularioDelAsistente());
  }

  private ofrecerFormularioAlAsistente(): void {
    this.quitarFormularioDelAsistente();
    this.soltarAsistente = this.assistantForms.registrar({
      nombre: this.editing() ? 'Editar trabajo' : 'Nuevo trabajo',
      descripcion: 'Trabajo o tarea para un curso',
      campos: [
        { campo: 'title', etiqueta: 'Titulo', tipo: 'texto', ayuda: 'Nombre del trabajo' },
        {
          campo: 'description',
          etiqueta: 'Instrucciones',
          tipo: 'texto largo',
          ayuda: 'Que debe hacer el alumno, como se evalua y que debe entregar',
        },
      ],
      leer: (campo) => String(this.form.get(campo)?.value ?? ''),
      escribir: (campo, valor) => this.form.get(campo)?.setValue(valor),
    });
  }

  private quitarFormularioDelAsistente(): void {
    this.soltarAsistente?.();
    this.soltarAsistente = null;
  }

  ngOnInit(): void {
    this.academic.myCourseAssignments().subscribe({
      next: (courses) => this.courses.set(courses),
      error: () => undefined,
    });
    this.load(0);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.assignments
      .forTeacher(page, 10, this.courseFilter ?? undefined, this.statusFilter ?? undefined)
      .subscribe({
        next: (response) => {
          this.page.set(response);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.form.reset({
      courseAssignmentId: this.courses()[0]?.id ?? 0,
      title: '',
      description: '',
      type: 'FILE_UPLOAD',
      maxScore: 20,
      startDate: nowInput(),
      dueDate: plusDaysInput(7),
      allowLate: false,
      latePenaltyPercent: 0,
    });
    this.pendingFiles.set([]);
    this.formOpen.set(true);
  }

  protected openEdit(item: AssignmentResponse): void {
    this.editing.set(item);
    this.form.reset({
      courseAssignmentId: item.courseAssignmentId,
      title: item.title,
      description: item.description ?? '',
      type: item.type,
      maxScore: item.maxScore,
      startDate: toLocalInput(item.startDate),
      dueDate: toLocalInput(item.dueDate),
      allowLate: item.allowLate,
      latePenaltyPercent: item.latePenaltyPercent,
    });
    this.pendingFiles.set([]);
    this.formOpen.set(true);
  }

  protected queueFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    const selected = Array.from(input.files ?? []);
    input.value = '';
    const tooLarge = selected.filter((file) => file.size > MAX_FILE_BYTES);
    if (tooLarge.length) {
      void this.alerts.warning(
        'Archivo muy pesado',
        `${tooLarge.map((file) => file.name).join(', ')} supera el maximo de 50 MB.`,
      );
    }
    const accepted = selected.filter((file) => file.size <= MAX_FILE_BYTES);
    this.pendingFiles.update((files) => [...files, ...accepted]);
  }

  protected removePending(index: number): void {
    this.pendingFiles.update((files) => files.filter((_, position) => position !== index));
  }

  protected sizeLabel(bytes: number): string {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  protected async save(): Promise<void> {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const payload = {
      courseAssignmentId: value.courseAssignmentId,
      title: value.title,
      description: value.description || null,
      type: value.type,
      maxScore: value.maxScore,
      startDate: fromLocalInput(value.startDate),
      dueDate: fromLocalInput(value.dueDate),
      allowLate: value.allowLate,
      latePenaltyPercent: value.allowLate ? value.latePenaltyPercent : 0,
    };

    const editing = this.editing();
    const result = await this.alerts.run({
      title: editing ? 'Guardar cambios' : 'Registrar trabajo',
      text: editing
        ? `Se actualizara "${payload.title}".`
        : `Se creara "${payload.title}" como borrador. Podras publicarlo cuando este listo.`,
      confirmText: editing ? 'Si, guardar' : 'Si, registrar',
      action: () =>
        editing ? this.assignments.update(editing.id, payload) : this.assignments.create(payload),
      successTitle: editing ? 'Trabajo actualizado' : 'Trabajo registrado',
      busy: this.saving,
    });
    if (result) {
      await this.uploadPending(result.id);
      this.formOpen.set(false);
      this.load(this.page().page);
    }
  }

  private async uploadPending(assignmentId: number): Promise<void> {
    const files = this.pendingFiles();
    if (!files.length) {
      return;
    }
    const uploaded = await this.alerts.task({
      loadingTitle: files.length === 1 ? 'Subiendo material' : `Subiendo ${files.length} archivos`,
      loadingText: files.map((file) => file.name).join(', '),
      action: () => concat(...files.map((file) => this.assignments.addFile(assignmentId, file))).pipe(toArray()),
      busy: this.saving,
    });
    if (uploaded) {
      this.pendingFiles.set([]);
      this.toast.success(
        uploaded.length === 1 ? 'Material adjuntado' : `${uploaded.length} archivos adjuntados`,
      );
    }
  }

  protected async publish(item: AssignmentResponse): Promise<void> {
    const result = await this.alerts.run({
      title: 'Publicar trabajo',
      text: `"${item.title}" sera visible para los alumnos y recibiran una notificacion.`,
      confirmText: 'Si, publicar',
      tone: 'success',
      action: () => this.assignments.publish(item.id),
      successTitle: 'Trabajo publicado',
      successText: 'Los alumnos ya pueden verlo.',
      busy: this.acting,
    });
    if (result) {
      this.load(this.page().page);
    }
  }

  protected async close(item: AssignmentResponse): Promise<void> {
    const result = await this.alerts.run({
      title: 'Cerrar entregas',
      text: `Los alumnos ya no podran entregar "${item.title}".`,
      confirmText: 'Si, cerrar',
      tone: 'danger',
      action: () => this.assignments.close(item.id),
      successTitle: 'Trabajo cerrado',
      busy: this.acting,
    });
    if (result) {
      this.load(this.page().page);
    }
  }

  protected statusOf(item: AssignmentResponse) {
    return ASSIGNMENT_STATUS[item.status];
  }
}
