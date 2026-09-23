import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AcademicService } from '../../core/api/academic.service';
import { SubmissionsService } from '../../core/api/submissions.service';
import { CourseAssignmentResponse } from '../../core/models/academic.models';
import { SubmissionResponse, SubmissionStatus } from '../../core/models/assignment.models';
import { PageResponse, emptyPage } from '../../core/models/api.models';
import { StatusBadge } from '../../shared/components/status-badge';
import { SUBMISSION_STATUS } from '../../shared/labels';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Paginator } from '../../shared/ui/paginator';
import { Spinner } from '../../shared/ui/spinner';

const STATUS_OPTIONS: { value: SubmissionStatus | null; label: string }[] = [
  { value: null, label: 'Todos los estados' },
  { value: 'PENDING', label: 'Pendientes' },
  { value: 'SUBMITTED', label: 'Entregados' },
  { value: 'GRADED', label: 'Calificados' },
  { value: 'RETURNED', label: 'Devueltos' },
  { value: 'MISSING', label: 'No entregados' },
];

@Component({
  selector: 'app-student-assignments-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    Paginator,
    StatusBadge,
    Icon,
    Spinner,
    EmptyState,
    RouterLink,
    FormsModule,
    DatePipe,
  ],
  template: `
    <app-page-header title="Mis trabajos" subtitle="Trabajos asignados por tus docentes">
      <select class="field-control w-auto min-w-48" [(ngModel)]="statusFilter" (ngModelChange)="load(0)">
        @for (option of statusOptions; track option.label) {
          <option [ngValue]="option.value">{{ option.label }}</option>
        }
      </select>
    </app-page-header>

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando trabajos" /></div>
    } @else if (page().content.length) {
      <div class="grid gap-4 lg:grid-cols-2">
        @for (item of page().content; track item.id) {
          <a
            [routerLink]="['/alumno/trabajos', item.assignmentId]"
            class="card card-pad block transition hover:border-pine-300 hover:shadow-md"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="text-[11px] font-semibold uppercase tracking-wide text-pine-300">
                  {{ item.courseName }}
                </p>
                <h2 class="mt-1 truncate text-base font-semibold text-pine-900">
                  {{ item.assignmentTitle }}
                </h2>
              </div>
              <app-status-badge [label]="statusOf(item).label" [tone]="statusOf(item).tone" />
            </div>

            <div class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-pine-500">
              <span class="inline-flex items-center gap-1.5">
                <app-icon name="clock" [size]="14" />
                Vence {{ item.dueDate | date: 'd MMM, h:mm a' }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <app-icon [name]="item.assignmentType === 'QUIZ' ? 'check-square' : 'paperclip'" [size]="14" />
                {{ item.assignmentType === 'QUIZ' ? 'Cuestionario' : 'Archivo o enlace' }}
              </span>
              @if (item.late) {
                <span class="inline-flex items-center gap-1.5 font-semibold text-blush-700">
                  <app-icon name="alert-triangle" [size]="14" />
                  Entrega tardia
                </span>
              }
            </div>

            <div class="mt-4 flex items-center justify-between border-t border-pine-50 pt-3">
              <span class="text-xs text-pine-400">
                @if (item.score !== undefined && item.score !== null) {
                  Nota obtenida
                } @else {
                  Puntaje maximo
                }
              </span>
              <span class="text-sm font-semibold text-pine-900">
                @if (item.score !== undefined && item.score !== null) {
                  {{ item.score }} / {{ item.maxScore }}
                } @else {
                  {{ item.maxScore }}
                }
              </span>
            </div>
          </a>
        }
      </div>

      <div class="card mt-4">
        <app-paginator
          [page]="page().page"
          [size]="page().size"
          [totalElements]="page().totalElements"
          [totalPages]="page().totalPages"
          [first]="page().first"
          [last]="page().last"
          (pageChange)="load($event)"
        />
      </div>
    } @else {
      <div class="card">
        <app-empty-state
          icon="check-square"
          title="Sin trabajos"
          description="No tienes trabajos asignados para este filtro."
        />
      </div>
    }
  `,
})
export class StudentAssignmentsPage implements OnInit {
  private readonly submissions = inject(SubmissionsService);
  private readonly academic = inject(AcademicService);

  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly loading = signal(true);
  protected readonly page = signal<PageResponse<SubmissionResponse>>(emptyPage());
  protected readonly courses = signal<CourseAssignmentResponse[]>([]);
  protected statusFilter: SubmissionStatus | null = null;

  ngOnInit(): void {
    this.academic.myStudentCourses().subscribe({
      next: (courses) => this.courses.set(courses),
      error: () => undefined,
    });
    this.load(0);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.submissions.mine(page, 12, this.statusFilter ?? undefined).subscribe({
      next: (response) => {
        this.page.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected statusOf(item: SubmissionResponse) {
    return SUBMISSION_STATUS[item.status];
  }
}
