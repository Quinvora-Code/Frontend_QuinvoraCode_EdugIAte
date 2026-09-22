import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AcademicService } from '../../core/api/academic.service';
import { PeopleService } from '../../core/api/people.service';
import {
  CourseAssignmentRequest,
  CourseAssignmentResponse,
  CourseRequest,
  CourseResponse,
  SectionResponse,
} from '../../core/models/academic.models';
import { TeacherResponse } from '../../core/models/people.models';
import { PageResponse, emptyPage } from '../../core/models/api.models';
import { AlertsService } from '../../core/ui/alerts.service';
import { StatusBadge } from '../../shared/components/status-badge';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Modal } from '../../shared/ui/modal';
import { PageHeader } from '../../shared/ui/page-header';
import { Paginator } from '../../shared/ui/paginator';
import { Spinner } from '../../shared/ui/spinner';

type Tab = 'catalog' | 'assignments';

@Component({
  selector: 'app-courses-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Paginator, StatusBadge, Modal, Icon, Spinner, EmptyState, FormsModule],
  template: `
    <app-page-header title="Cursos" subtitle="Catalogo institucional y asignacion por salon" />

    <div class="tab-group mb-5">
      <button
        type="button"
        class="tab"
        [class.tab-active]="tab() === 'catalog'"
        (click)="tab.set('catalog')"
      >
        Catalogo
      </button>
      <button
        type="button"
        class="tab"
        [class.tab-active]="tab() === 'assignments'"
        (click)="switchToAssignments()"
      >
        Asignacion por salon
      </button>
    </div>

    @if (tab() === 'catalog') {
      <section class="card overflow-hidden">
        <header class="flex flex-wrap items-center justify-between gap-3 border-b border-navy-100 px-5 py-4">
          <input
            type="search"
            class="field-control max-w-xs"
            placeholder="Buscar curso"
            [(ngModel)]="search"
            (ngModelChange)="loadCourses(0)"
          />
          <button
            type="button"
            class="btn btn-primary"
            (click)="openCourseForm()"
          >
            <app-icon name="plus" [size]="16" />
            Nuevo curso
          </button>
        </header>

        @if (loadingCourses()) {
          <div class="flex justify-center py-16"><app-spinner /></div>
        } @else if (courses().content.length) {
          <div class="overflow-x-auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Codigo</th>
                  <th>Curso</th>
                  <th>Area</th>
                  <th>Estado</th>
                  <th class="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (course of courses().content; track course.id) {
                  <tr>
                    <td class="font-mono text-xs font-semibold text-navy-500">{{ course.code }}</td>
                    <td>
                      <p class="font-medium text-navy-800">{{ course.name }}</p>
                      @if (course.description) {
                        <p class="line-clamp-1 max-w-md text-xs text-navy-400">
                          {{ course.description }}
                        </p>
                      }
                    </td>
                    <td class="text-sm">{{ course.area || '-' }}</td>
                    <td>
                      <app-status-badge
                        [label]="course.active ? 'Activo' : 'Inactivo'"
                        [tone]="course.active ? 'success' : 'muted'"
                      />
                    </td>
                    <td>
                      <div class="flex justify-end gap-1">
                        <button
                          type="button"
                          class="btn-icon"
                          (click)="openCourseForm(course)"
                          aria-label="Editar"
                        >
                          <app-icon name="pencil" [size]="16" />
                        </button>
                        <button
                          type="button"
                          class="rounded-lg p-1.5 transition"
                          [class]="
                            course.active
                              ? 'text-blush-600 hover:bg-blush-100'
                              : 'text-mint-600 hover:bg-mint-100'
                          "
                          [disabled]="acting()"
                          (click)="toggleCourse(course)"
                          [attr.aria-label]="course.active ? 'Desactivar' : 'Activar'"
                        >
                          <app-icon [name]="course.active ? 'x' : 'check-circle'" [size]="16" />
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-paginator
            [page]="courses().page"
            [size]="courses().size"
            [totalElements]="courses().totalElements"
            [totalPages]="courses().totalPages"
            [first]="courses().first"
            [last]="courses().last"
            (pageChange)="loadCourses($event)"
          />
        } @else {
          <app-empty-state icon="book-open" title="Sin cursos" description="Registra el primer curso." />
        }
      </section>
    } @else {
      <section class="card overflow-hidden">
        <header class="flex flex-wrap items-center justify-between gap-3 border-b border-navy-100 px-5 py-4">
          <select
            class="field-control w-auto min-w-56"
            [(ngModel)]="selectedSection"
            (ngModelChange)="loadAssignments()"
          >
            @for (section of sections(); track section.id) {
              <option [ngValue]="section.id">{{ section.displayName }}</option>
            }
          </select>
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="!selectedSection"
            (click)="openAssignmentForm()"
          >
            <app-icon name="plus" [size]="16" />
            Asignar curso
          </button>
        </header>

        @if (loadingAssignments()) {
          <div class="flex justify-center py-16"><app-spinner /></div>
        } @else if (assignments().length) {
          <div class="overflow-x-auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Curso</th>
                  <th>Docente</th>
                  <th>Horas semanales</th>
                  <th class="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (item of assignments(); track item.id) {
                  <tr>
                    <td>
                      <p class="font-medium text-navy-800">{{ item.courseName }}</p>
                      <p class="text-xs text-navy-400">{{ item.courseCode }}</p>
                    </td>
                    <td class="text-sm">{{ item.teacherName }}</td>
                    <td class="text-sm">{{ item.weeklyHours }}</td>
                    <td>
                      <div class="flex justify-end gap-1">
                        <button
                          type="button"
                          class="btn-icon"
                          (click)="openAssignmentForm(item)"
                          aria-label="Editar"
                        >
                          <app-icon name="pencil" [size]="16" />
                        </button>
                        <button
                          type="button"
                          class="btn-icon btn-icon-danger"
                          [disabled]="acting()"
                          (click)="removeAssignment(item)"
                          aria-label="Quitar"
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
        } @else {
          <app-empty-state
            icon="book"
            title="Sin cursos asignados"
            description="Asigna los cursos que se dictan en este salon."
          />
        }
      </section>
    }

    @if (courseFormOpen()) {
      <app-modal
        [title]="editingCourse() ? 'Editar curso' : 'Nuevo curso'"
        (closed)="courseFormOpen.set(false)"
      >
        <div class="space-y-4">
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="field-label" for="code">Codigo</label>
              <input
                id="code"
                type="text"
                maxlength="20"
                class="field-control uppercase"
                [(ngModel)]="courseDraft.code"
              />
            </div>
            <div>
              <label class="field-label" for="area">Area</label>
              <input id="area" type="text" class="field-control" [(ngModel)]="courseDraft.area" />
            </div>
          </div>
          <div>
            <label class="field-label" for="courseName">Nombre</label>
            <input id="courseName" type="text" class="field-control" [(ngModel)]="courseDraft.name" />
          </div>
          <div>
            <label class="field-label" for="description">Descripcion</label>
            <textarea
              id="description"
              rows="3"
              class="field-control"
              [(ngModel)]="courseDraft.description"
            ></textarea>
          </div>
        </div>
        <div modalFooter class="flex gap-2">
          <button
            type="button"
            class="btn btn-secondary"
            (click)="courseFormOpen.set(false)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-primary"
            [class.is-busy]="saving()"
            [disabled]="saving()"
            (click)="saveCourse()"
          >
            Guardar
          </button>
        </div>
      </app-modal>
    }

    @if (assignmentFormOpen()) {
      <app-modal
        [title]="editingAssignment() ? 'Editar asignacion' : 'Asignar curso al salon'"
        (closed)="assignmentFormOpen.set(false)"
      >
        <div class="space-y-4">
          <div>
            <label class="field-label" for="courseId">Curso</label>
            <select id="courseId" class="field-control" [(ngModel)]="assignmentDraft.courseId">
              @for (course of activeCourses(); track course.id) {
                <option [ngValue]="course.id">{{ course.name }}</option>
              }
            </select>
          </div>
          <div>
            <label class="field-label" for="teacherId">Docente</label>
            <select id="teacherId" class="field-control" [(ngModel)]="assignmentDraft.teacherId">
              @for (teacher of teachers(); track teacher.id) {
                <option [ngValue]="teacher.id">{{ teacher.person.fullName }}</option>
              }
            </select>
          </div>
          <div>
            <label class="field-label" for="weeklyHours">Horas semanales</label>
            <input
              id="weeklyHours"
              type="number"
              min="1"
              max="20"
              class="field-control"
              [(ngModel)]="assignmentDraft.weeklyHours"
            />
          </div>
        </div>
        <div modalFooter class="flex gap-2">
          <button
            type="button"
            class="btn btn-secondary"
            (click)="assignmentFormOpen.set(false)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-primary"
            [class.is-busy]="saving()"
            [disabled]="saving()"
            (click)="saveAssignment()"
          >
            Guardar
          </button>
        </div>
      </app-modal>
    }
  `,
})
export class CoursesPage implements OnInit {
  private readonly academic = inject(AcademicService);
  private readonly people = inject(PeopleService);
  private readonly alerts = inject(AlertsService);

  protected readonly tab = signal<Tab>('catalog');
  protected readonly loadingCourses = signal(true);
  protected readonly saving = signal(false);
  protected readonly acting = signal(false);
  protected readonly loadingAssignments = signal(false);
  protected readonly courseFormOpen = signal(false);
  protected readonly assignmentFormOpen = signal(false);
  protected readonly editingCourse = signal<CourseResponse | null>(null);
  protected readonly editingAssignment = signal<CourseAssignmentResponse | null>(null);

  protected readonly courses = signal<PageResponse<CourseResponse>>(emptyPage());
  protected readonly activeCourses = signal<CourseResponse[]>([]);
  protected readonly sections = signal<SectionResponse[]>([]);
  protected readonly assignments = signal<CourseAssignmentResponse[]>([]);
  protected readonly teachers = signal<TeacherResponse[]>([]);

  protected search = '';
  protected selectedSection: number | null = null;
  protected courseDraft: CourseRequest = this.emptyCourse();
  protected assignmentDraft: CourseAssignmentRequest = this.emptyAssignment();

  ngOnInit(): void {
    this.loadCourses(0);
    this.academic.activeCourses().subscribe({ next: (courses) => this.activeCourses.set(courses) });
    this.people.activeTeachers().subscribe({ next: (teachers) => this.teachers.set(teachers) });
    this.academic.sections().subscribe({
      next: (sections) => {
        this.sections.set(sections);
        this.selectedSection = sections[0]?.id ?? null;
      },
    });
  }

  protected switchToAssignments(): void {
    this.tab.set('assignments');
    this.loadAssignments();
  }

  protected loadCourses(page: number): void {
    this.loadingCourses.set(true);
    this.academic.courses(page, 15, this.search || undefined).subscribe({
      next: (response) => {
        this.courses.set(response);
        this.loadingCourses.set(false);
      },
      error: () => this.loadingCourses.set(false),
    });
  }

  protected loadAssignments(): void {
    if (!this.selectedSection) {
      return;
    }
    this.loadingAssignments.set(true);
    this.academic.sectionCourseAssignments(this.selectedSection).subscribe({
      next: (items) => {
        this.assignments.set(items);
        this.loadingAssignments.set(false);
      },
      error: () => this.loadingAssignments.set(false),
    });
  }

  protected openCourseForm(course?: CourseResponse): void {
    this.editingCourse.set(course ?? null);
    this.courseDraft = course
      ? {
          code: course.code,
          name: course.name,
          description: course.description ?? '',
          area: course.area ?? '',
        }
      : this.emptyCourse();
    this.courseFormOpen.set(true);
  }

  protected async saveCourse(): Promise<void> {
    const payload = { ...this.courseDraft, code: this.courseDraft.code.trim().toUpperCase() };
    if (!payload.code || !payload.name.trim()) {
      await this.alerts.warning('Faltan datos', 'Ingresa el codigo y el nombre del curso.');
      return;
    }
    const editing = this.editingCourse();
    const result = await this.alerts.run({
      title: editing ? 'Guardar cambios' : 'Registrar curso',
      text: `${payload.code} · ${payload.name}`,
      confirmText: editing ? 'Si, guardar' : 'Si, registrar',
      action: () =>
        editing ? this.academic.updateCourse(editing.id, payload) : this.academic.createCourse(payload),
      successTitle: editing ? 'Curso actualizado' : 'Curso registrado',
      busy: this.saving,
    });
    if (result) {
      this.courseFormOpen.set(false);
      this.loadCourses(this.courses().page);
      this.academic.activeCourses().subscribe({ next: (list) => this.activeCourses.set(list) });
    }
  }

  protected async toggleCourse(course: CourseResponse): Promise<void> {
    const deactivate = course.active;
    const result = await this.alerts.run({
      title: deactivate ? 'Desactivar curso' : 'Activar curso',
      text: deactivate
        ? `${course.name} ya no podra asignarse a nuevos salones.`
        : `${course.name} volvera a estar disponible para asignaciones.`,
      confirmText: deactivate ? 'Si, desactivar' : 'Si, activar',
      tone: deactivate ? 'danger' : 'success',
      action: () => this.academic.changeCourseStatus(course.id, !course.active),
      successTitle: deactivate ? 'Curso desactivado' : 'Curso activado',
      busy: this.acting,
    });
    if (result) {
      this.loadCourses(this.courses().page);
    }
  }

  protected openAssignmentForm(item?: CourseAssignmentResponse): void {
    this.editingAssignment.set(item ?? null);
    this.assignmentDraft = item
      ? {
          sectionId: item.sectionId,
          courseId: item.courseId,
          teacherId: item.teacherId,
          weeklyHours: item.weeklyHours,
        }
      : this.emptyAssignment();
    this.assignmentFormOpen.set(true);
  }

  protected async saveAssignment(): Promise<void> {
    const payload: CourseAssignmentRequest = {
      ...this.assignmentDraft,
      sectionId: this.selectedSection ?? this.assignmentDraft.sectionId,
    };
    if (!payload.sectionId || !payload.courseId || !payload.teacherId) {
      await this.alerts.warning('Faltan datos', 'Selecciona el salon, el curso y el docente.');
      return;
    }
    const editing = this.editingAssignment();
    const result = await this.alerts.run({
      title: editing ? 'Guardar asignacion' : 'Asignar curso',
      text: editing
        ? 'Se actualizara el docente y las horas semanales del curso.'
        : 'El docente podra registrar notas, asistencia y trabajos en este salon.',
      confirmText: editing ? 'Si, guardar' : 'Si, asignar',
      action: () =>
        editing
          ? this.academic.updateCourseAssignment(editing.id, payload)
          : this.academic.createCourseAssignment(payload),
      successTitle: editing ? 'Asignacion actualizada' : 'Curso asignado',
      busy: this.saving,
    });
    if (result) {
      this.assignmentFormOpen.set(false);
      this.loadAssignments();
    }
  }

  protected async removeAssignment(item: CourseAssignmentResponse): Promise<void> {
    const result = await this.alerts.run({
      title: 'Quitar asignacion',
      text: `Se quitara ${item.courseName} (${item.teacherName}) de este salon.`,
      confirmText: 'Si, quitar',
      tone: 'danger',
      action: () => this.academic.deleteCourseAssignment(item.id),
      successTitle: 'Asignacion eliminada',
      busy: this.acting,
    });
    if (result) {
      this.loadAssignments();
    }
  }

  private emptyCourse(): CourseRequest {
    return { code: '', name: '', description: '', area: '' };
  }

  private emptyAssignment(): CourseAssignmentRequest {
    return {
      sectionId: this.selectedSection ?? 0,
      courseId: this.activeCourses()[0]?.id ?? 0,
      teacherId: this.teachers()[0]?.id ?? 0,
      weeklyHours: 2,
    };
  }
}
