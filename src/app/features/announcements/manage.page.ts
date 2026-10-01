import { DatePipe } from '@angular/common';
import { catchError, map, of, switchMap } from 'rxjs';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AcademicService } from '../../core/api/academic.service';
import { AnnouncementsService } from '../../core/api/announcements.service';
import { AssistantFormsService } from '../../core/assistant/assistant-forms.service';
import { SessionStore } from '../../core/auth/session.store';
import {
  AnnouncementAudience,
  AnnouncementPriority,
  AnnouncementRequest,
  AnnouncementResponse,
  AnnouncementStatus,
} from '../../core/models/announcement.models';
import { CourseAssignmentResponse, SectionResponse } from '../../core/models/academic.models';
import { PageResponse, emptyPage } from '../../core/models/api.models';
import { AlertsService } from '../../core/ui/alerts.service';
import { ToastService } from '../../core/ui/toast.service';
import { StatusBadge } from '../../shared/components/status-badge';
import { ANNOUNCEMENT_AUDIENCE, ANNOUNCEMENT_PRIORITY, ANNOUNCEMENT_STATUS } from '../../shared/labels';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Modal } from '../../shared/ui/modal';
import { PageHeader } from '../../shared/ui/page-header';
import { Paginator } from '../../shared/ui/paginator';
import { Spinner } from '../../shared/ui/spinner';

const AUDIENCES: AnnouncementAudience[] = ['ALL', 'TEACHERS', 'STUDENTS', 'STAFF', 'CUSTOM'];
const PRIORITIES: AnnouncementPriority[] = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];

@Component({
  selector: 'app-announcements-manage-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    Paginator,
    StatusBadge,
    Modal,
    Icon,
    Spinner,
    EmptyState,
    FormsModule,
    DatePipe,
  ],
  template: `
    <app-page-header
      title="Anuncios"
      [subtitle]="isTeacher() ? 'Comunicados para tus salones' : 'Comunicados institucionales'"
    >
      <select class="field-control w-auto min-w-44" [(ngModel)]="statusFilter" (ngModelChange)="load(0)">
        <option [ngValue]="null">Todos los estados</option>
        <option value="DRAFT">Borradores</option>
        <option value="PUBLISHED">Publicados</option>
        <option value="ARCHIVED">Archivados</option>
      </select>
      <button
        type="button"
        class="btn btn-primary"
        (click)="openCreate()"
      >
        <app-icon name="plus" [size]="16" />
        Nuevo anuncio
      </button>
    </app-page-header>

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando anuncios" /></div>
    } @else if (page().content.length) {
      <section class="card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>Titulo</th>
                <th>Audiencia</th>
                <th>Prioridad</th>
                <th>Publicado</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (item of page().content; track item.id) {
                <tr>
                  <td>
                    <p class="font-semibold text-pine-900">{{ item.title }}</p>
                    <p class="line-clamp-1 max-w-md text-xs text-pine-400">{{ item.content }}</p>
                  </td>
                  <td class="text-sm">{{ audienceLabel(item.audience) }}</td>
                  <td>
                    <app-status-badge
                      [label]="priorityOf(item).label"
                      [tone]="priorityOf(item).tone"
                    />
                  </td>
                  <td class="whitespace-nowrap text-sm">
                    {{ item.publishedAt ? (item.publishedAt | date: 'd MMM, h:mm a') : '-' }}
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
                          class="btn-icon"
                          title="Archivar"
                          [disabled]="acting()"
                          (click)="archive(item)"
                        >
                          <app-icon name="inbox" [size]="16" />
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
                      <button
                        type="button"
                        class="btn-icon btn-icon-danger"
                        title="Eliminar"
                          [disabled]="acting()"
                        (click)="remove(item)"
                      >
                        <app-icon name="trash" [size]="16" />
                      </button>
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
          icon="megaphone"
          title="Sin anuncios"
          description="Publica el primer comunicado."
        />
      </div>
    }

    @if (formOpen()) {
      <app-modal
        [title]="editing() ? 'Editar anuncio' : 'Nuevo anuncio'"
        widthClass="sm:max-w-2xl"
        (closed)="formOpen.set(false)"
      >
        <div class="space-y-4">
          <div>
            <label class="field-label" for="title">Titulo</label>
            <input id="title" type="text" class="field-control" [(ngModel)]="draft.title" />
          </div>

          <div>
            <label class="field-label" for="content">Descripcion</label>
            <textarea
              id="content"
              rows="5"
              class="field-control"
              [(ngModel)]="draft.content"
            ></textarea>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            @if (!isTeacher()) {
              <div>
                <label class="field-label" for="audience">Quien puede verlo</label>
                <select id="audience" class="field-control" [(ngModel)]="draft.audience">
                  @for (option of audiences; track option) {
                    <option [ngValue]="option">{{ audienceLabel(option) }}</option>
                  }
                </select>
              </div>
            }
            <div>
              <label class="field-label" for="priority">Prioridad</label>
              <select id="priority" class="field-control" [(ngModel)]="draft.priority">
                @for (option of priorities; track option) {
                  <option [ngValue]="option">{{ priorityLabel(option) }}</option>
                }
              </select>
            </div>
          </div>

          @if (showTargets()) {
            <div>
              <label class="field-label">Salones destinatarios</label>
              <div class="max-h-44 space-y-1.5 overflow-y-auto rounded-xl border border-pine-100 p-3">
                @for (section of targetSections(); track section.id) {
                  <label class="flex items-center gap-2.5 text-sm text-pine-700">
                    <input
                      type="checkbox"
                      class="h-4 w-4 accent-pine-700"
                      [checked]="selectedSections().includes(section.id)"
                      (change)="toggleSection(section.id)"
                    />
                    {{ section.displayName }}
                  </label>
                } @empty {
                  <p class="py-2 text-center text-xs text-pine-300">
                    No hay salones disponibles
                  </p>
                }
              </div>
              @if (isTeacher()) {
                <p class="mt-1.5 text-xs text-pine-400">
                  Si no seleccionas ninguno, el anuncio llega a todos tus salones.
                </p>
              }
            </div>
          }

          <label class="flex items-center gap-3 text-sm font-medium text-pine-700">
            <input type="checkbox" class="h-4 w-4 accent-pine-700" [(ngModel)]="draft.pinned" />
            Destacar en el panel principal
          </label>

          <div>
            <label class="field-label">Imagen (opcional)</label>
            <label
              class="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2
                border-dashed border-pine-200 px-4 py-4 text-sm font-medium text-pine-500
                transition hover:border-pine-400 hover:bg-pine-50"
            >
              <app-icon name="upload" [size]="18" />
              {{ imageName() || 'Seleccionar imagen' }}
              <input type="file" accept="image/*" class="hidden" (change)="pickImage($event)" />
            </label>
            <p class="mt-1.5 text-xs text-pine-400">jpg, png, webp o gif. Maximo 5 MB.</p>
          </div>
        </div>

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
export class AnnouncementsManagePage implements OnInit {
  private readonly service = inject(AnnouncementsService);
  private readonly assistantForms = inject(AssistantFormsService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly academic = inject(AcademicService);
  private readonly session = inject(SessionStore);
  private readonly toast = inject(ToastService);
  private readonly alerts = inject(AlertsService);

  protected readonly audiences = AUDIENCES;
  protected readonly priorities = PRIORITIES;

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly acting = signal(false);
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<AnnouncementResponse | null>(null);
  protected readonly page = signal<PageResponse<AnnouncementResponse>>(emptyPage());
  protected readonly sections = signal<SectionResponse[]>([]);
  protected readonly teacherCourses = signal<CourseAssignmentResponse[]>([]);
  protected readonly selectedSections = signal<number[]>([]);
  protected readonly imageName = signal('');

  protected statusFilter: AnnouncementStatus | null = null;
  protected imageFile: File | null = null;
  protected draft: AnnouncementRequest = this.emptyDraft();

  private soltarAsistente: (() => void) | null = null;

  protected readonly isTeacher = computed(() => this.session.role() === 'DOCENTE');

  constructor() {
    // Mientras el formulario este abierto, Coxi puede redactar directamente en el.
    effect(() => (this.formOpen() ? this.ofrecerFormularioAlAsistente() : this.quitarFormularioDelAsistente()));
    inject(DestroyRef).onDestroy(() => this.quitarFormularioDelAsistente());
  }

  private ofrecerFormularioAlAsistente(): void {
    this.quitarFormularioDelAsistente();
    this.soltarAsistente = this.assistantForms.registrar({
      nombre: this.editing() ? 'Editar anuncio' : 'Nuevo anuncio',
      descripcion: 'Anuncio del portal del colegio',
      campos: [
        { campo: 'title', etiqueta: 'Titulo', tipo: 'texto', ayuda: 'Claro y directo, maximo 160 caracteres' },
        {
          campo: 'content',
          etiqueta: 'Descripcion',
          tipo: 'texto largo',
          ayuda: 'Mensaje completo para la audiencia elegida',
        },
      ],
      leer: (campo) => (campo === 'title' ? this.draft.title : this.draft.content) ?? '',
      escribir: (campo, valor) => {
        if (campo === 'title') {
          this.draft.title = valor;
        } else if (campo === 'content') {
          this.draft.content = valor;
        }
        this.cdr.markForCheck();
      },
    });
  }

  private quitarFormularioDelAsistente(): void {
    this.soltarAsistente?.();
    this.soltarAsistente = null;
  }

  protected readonly targetSections = computed<SectionResponse[]>(() => {
    if (!this.isTeacher()) {
      return this.sections();
    }
    const allowed = new Set(this.teacherCourses().map((course) => course.sectionId));
    return this.sections().filter((section) => allowed.has(section.id));
  });

  protected readonly showTargets = computed(
    () => this.isTeacher() || this.draft.audience === 'CUSTOM',
  );

  ngOnInit(): void {
    this.academic.sections().subscribe({
      next: (sections) => this.sections.set(sections),
      error: () => undefined,
    });
    if (this.isTeacher()) {
      this.academic.myCourseAssignments().subscribe({
        next: (courses) => this.teacherCourses.set(courses),
        error: () => undefined,
      });
    }
    this.load(0);
  }

  protected load(page: number): void {
    this.loading.set(true);
    const request$ = this.isTeacher()
      ? this.service.mine(page, 10, this.statusFilter ?? undefined)
      : this.service.manage(page, 10, this.statusFilter ?? undefined);

    request$.subscribe({
      next: (response) => {
        this.page.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.draft = this.emptyDraft();
    this.selectedSections.set([]);
    this.imageFile = null;
    this.imageName.set('');
    this.formOpen.set(true);
  }

  protected openEdit(item: AnnouncementResponse): void {
    this.editing.set(item);
    this.draft = {
      title: item.title,
      content: item.content,
      audience: item.audience,
      priority: item.priority,
      pinned: item.pinned,
      expiresAt: item.expiresAt ?? null,
    };
    this.selectedSections.set(
      item.targets.filter((target) => target.targetType === 'SECTION').map((target) => target.targetId),
    );
    this.imageFile = null;
    this.imageName.set(item.image?.originalName ?? '');
    this.formOpen.set(true);
  }

  protected toggleSection(sectionId: number): void {
    this.selectedSections.update((current) =>
      current.includes(sectionId)
        ? current.filter((id) => id !== sectionId)
        : [...current, sectionId],
    );
  }

  protected pickImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.imageFile = file;
    this.imageName.set(file?.name ?? '');
  }

  protected async save(): Promise<void> {
    if (this.saving()) {
      return;
    }
    if (!this.draft.title.trim() || !this.draft.content.trim()) {
      await this.alerts.warning('Faltan datos', 'Completa el titulo y la descripcion del anuncio.');
      return;
    }
    if (this.showTargets() && !this.selectedSections().length) {
      await this.alerts.warning('Sin destinatarios', 'Selecciona al menos una seccion.');
      return;
    }

    const payload: AnnouncementRequest = {
      ...this.draft,
      targets: this.showTargets()
        ? this.selectedSections().map((sectionId) => ({
            targetType: 'SECTION' as const,
            targetId: sectionId,
          }))
        : [],
    };

    const editing = this.editing();
    const image = this.imageFile;
    const result = await this.alerts.run({
      title: editing ? 'Guardar cambios' : 'Registrar anuncio',
      text: editing
        ? `Se actualizara "${payload.title}".`
        : `"${payload.title}" se guardara como borrador hasta que lo publiques.`,
      confirmText: editing ? 'Si, guardar' : 'Si, registrar',
      action: () =>
        (editing ? this.service.update(editing.id, payload) : this.service.create(payload)).pipe(
          switchMap((saved) =>
            image
              ? this.service.uploadImage(saved.id, image).pipe(
                  map(() => saved),
                  catchError(() => {
                    this.toast.warning('El anuncio se guardo, pero la imagen no se pudo subir');
                    return of(saved);
                  }),
                )
              : of(saved),
          ),
        ),
      successTitle: editing ? 'Anuncio actualizado' : 'Anuncio registrado',
      busy: this.saving,
    });
    if (result) {
      this.formOpen.set(false);
      this.load(this.page().page);
    }
  }

  protected async publish(item: AnnouncementResponse): Promise<void> {
    const result = await this.alerts.run({
      title: 'Publicar anuncio',
      text: `"${item.title}" se mostrara a su audiencia y se enviaran notificaciones.`,
      confirmText: 'Si, publicar',
      tone: 'success',
      action: () => this.service.publish(item.id),
      successTitle: 'Anuncio publicado',
      busy: this.acting,
    });
    if (result) {
      this.load(this.page().page);
    }
  }

  protected async archive(item: AnnouncementResponse): Promise<void> {
    const result = await this.alerts.run({
      title: 'Archivar anuncio',
      text: `"${item.title}" dejara de mostrarse en el muro.`,
      confirmText: 'Si, archivar',
      tone: 'warning',
      action: () => this.service.archive(item.id),
      successTitle: 'Anuncio archivado',
      busy: this.acting,
    });
    if (result) {
      this.load(this.page().page);
    }
  }

  protected async remove(item: AnnouncementResponse): Promise<void> {
    const result = await this.alerts.run({
      title: 'Eliminar anuncio',
      text: `Se eliminara "${item.title}" de forma permanente.`,
      confirmText: 'Si, eliminar',
      tone: 'danger',
      action: () => this.service.remove(item.id),
      successTitle: 'Anuncio eliminado',
      busy: this.acting,
    });
    if (result) {
      this.load(this.page().page);
    }
  }

  protected audienceLabel(audience: AnnouncementAudience): string {
    return ANNOUNCEMENT_AUDIENCE[audience];
  }

  protected priorityLabel(priority: AnnouncementPriority): string {
    return ANNOUNCEMENT_PRIORITY[priority].label;
  }

  protected priorityOf(item: AnnouncementResponse) {
    return ANNOUNCEMENT_PRIORITY[item.priority];
  }

  protected statusOf(item: AnnouncementResponse) {
    return ANNOUNCEMENT_STATUS[item.status];
  }

  private emptyDraft(): AnnouncementRequest {
    return {
      title: '',
      content: '',
      audience: this.session.role() === 'DOCENTE' ? 'CUSTOM' : 'ALL',
      priority: 'NORMAL',
      pinned: false,
      expiresAt: null,
    };
  }
}
