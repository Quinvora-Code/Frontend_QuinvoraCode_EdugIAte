import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AcademicService } from '../../core/api/academic.service';
import { AnnouncementsService } from '../../core/api/announcements.service';
import { SessionStore } from '../../core/auth/session.store';
import { errorMessageOf } from '../../core/http/error.interceptor';
import {
  AnnouncementAudience,
  AnnouncementPriority,
  AnnouncementRequest,
  AnnouncementResponse,
  AnnouncementStatus,
} from '../../core/models/announcement.models';
import { CourseAssignmentResponse, SectionResponse } from '../../core/models/academic.models';
import { PageResponse, emptyPage } from '../../core/models/api.models';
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
        class="inline-flex items-center gap-2 rounded-xl bg-navy-800 px-4 py-2 text-sm font-semibold
          text-white transition hover:bg-navy-900"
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
                    <p class="font-semibold text-navy-900">{{ item.title }}</p>
                    <p class="line-clamp-1 max-w-md text-xs text-navy-400">{{ item.content }}</p>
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
                          class="rounded-lg p-1.5 text-mint-600 transition hover:bg-mint-100"
                          title="Publicar"
                          (click)="publish(item)"
                        >
                          <app-icon name="send" [size]="16" />
                        </button>
                      }
                      @if (item.status === 'PUBLISHED') {
                        <button
                          type="button"
                          class="rounded-lg p-1.5 text-navy-500 transition hover:bg-navy-50"
                          title="Archivar"
                          (click)="archive(item)"
                        >
                          <app-icon name="inbox" [size]="16" />
                        </button>
                      }
                      <button
                        type="button"
                        class="rounded-lg p-1.5 text-navy-500 transition hover:bg-navy-50"
                        title="Editar"
                        (click)="openEdit(item)"
                      >
                        <app-icon name="pencil" [size]="16" />
                      </button>
                      <button
                        type="button"
                        class="rounded-lg p-1.5 text-blush-600 transition hover:bg-blush-100"
                        title="Eliminar"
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
              <div class="max-h-44 space-y-1.5 overflow-y-auto rounded-xl border border-navy-100 p-3">
                @for (section of targetSections(); track section.id) {
                  <label class="flex items-center gap-2.5 text-sm text-navy-700">
                    <input
                      type="checkbox"
                      class="h-4 w-4 accent-navy-700"
                      [checked]="selectedSections().includes(section.id)"
                      (change)="toggleSection(section.id)"
                    />
                    {{ section.displayName }}
                  </label>
                } @empty {
                  <p class="py-2 text-center text-xs text-navy-300">
                    No hay salones disponibles
                  </p>
                }
              </div>
              @if (isTeacher()) {
                <p class="mt-1.5 text-xs text-navy-400">
                  Si no seleccionas ninguno, el anuncio llega a todos tus salones.
                </p>
              }
            </div>
          }

          <label class="flex items-center gap-3 text-sm font-medium text-navy-700">
            <input type="checkbox" class="h-4 w-4 accent-navy-700" [(ngModel)]="draft.pinned" />
            Destacar en el panel principal
          </label>

          <div>
            <label class="field-label">Imagen (opcional)</label>
            <label
              class="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2
                border-dashed border-navy-200 px-4 py-4 text-sm font-medium text-navy-500
                transition hover:border-navy-400 hover:bg-navy-50"
            >
              <app-icon name="upload" [size]="18" />
              {{ imageName() || 'Seleccionar imagen' }}
              <input type="file" accept="image/*" class="hidden" (change)="pickImage($event)" />
            </label>
            <p class="mt-1.5 text-xs text-navy-400">jpg, png, webp o gif. Maximo 5 MB.</p>
          </div>
        </div>

        <div modalFooter class="flex gap-2">
          <button
            type="button"
            class="rounded-xl border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-600
              transition hover:bg-navy-50"
            (click)="formOpen.set(false)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl bg-navy-800 px-4 py-2 text-sm
              font-semibold text-white transition hover:bg-navy-900
              disabled:cursor-not-allowed disabled:opacity-60"
            [disabled]="saving()"
            (click)="save()"
          >
            @if (saving()) {
              <app-spinner [size]="16" />
            }
            Guardar
          </button>
        </div>
      </app-modal>
    }
  `,
})
export class AnnouncementsManagePage implements OnInit {
  private readonly service = inject(AnnouncementsService);
  private readonly academic = inject(AcademicService);
  private readonly session = inject(SessionStore);
  private readonly toast = inject(ToastService);

  protected readonly audiences = AUDIENCES;
  protected readonly priorities = PRIORITIES;

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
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

  protected readonly isTeacher = computed(() => this.session.role() === 'DOCENTE');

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

  protected save(): void {
    if (this.saving() || !this.draft.title.trim() || !this.draft.content.trim()) {
      this.toast.warning('Completa el titulo y la descripcion');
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

    this.saving.set(true);
    const editing = this.editing();
    const request$ = editing
      ? this.service.update(editing.id, payload)
      : this.service.create(payload);

    request$.subscribe({
      next: (saved) => {
        if (this.imageFile) {
          this.service.uploadImage(saved.id, this.imageFile).subscribe({
            next: () => this.finishSave(!!editing),
            error: () => this.finishSave(!!editing),
          });
          return;
        }
        this.finishSave(!!editing);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.toast.error(errorMessageOf(error));
      },
    });
  }

  protected publish(item: AnnouncementResponse): void {
    this.service.publish(item.id).subscribe({
      next: () => {
        this.toast.success('Anuncio publicado');
        this.load(this.page().page);
      },
    });
  }

  protected archive(item: AnnouncementResponse): void {
    this.service.archive(item.id).subscribe({
      next: () => {
        this.toast.success('Anuncio archivado');
        this.load(this.page().page);
      },
    });
  }

  protected remove(item: AnnouncementResponse): void {
    this.service.remove(item.id).subscribe({
      next: () => {
        this.toast.success('Anuncio eliminado');
        this.load(this.page().page);
      },
    });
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

  private finishSave(wasEditing: boolean): void {
    this.saving.set(false);
    this.formOpen.set(false);
    this.toast.success(wasEditing ? 'Anuncio actualizado' : 'Anuncio creado');
    this.load(this.page().page);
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
