import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { AcademicService } from '../../core/api/academic.service';
import { CourseAssignmentResponse } from '../../core/models/academic.models';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Spinner } from '../../shared/ui/spinner';

@Component({
  selector: 'app-student-courses-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Icon, Spinner, EmptyState],
  template: `
    <app-page-header title="Mis cursos" subtitle="Cursos asignados a tu salon este anio" />

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando cursos" /></div>
    } @else if (courses().length) {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        @for (course of courses(); track course.id) {
          <article class="card card-pad flex gap-4">
            <span class="h-fit rounded-xl bg-pine-50 p-2.5 text-pine-600">
              <app-icon name="book-open" [size]="22" />
            </span>
            <div class="min-w-0">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-pine-300">
                {{ course.courseCode }}
              </p>
              <h2 class="mt-0.5 text-base font-semibold leading-snug text-pine-900">
                {{ course.courseName }}
              </h2>
              <p class="mt-1.5 text-sm text-pine-500">{{ course.teacherName }}</p>
              <p class="mt-1 text-xs text-pine-400">
                {{ course.weeklyHours }} horas semanales
                @if (course.courseArea) {
                  · {{ course.courseArea }}
                }
              </p>
            </div>
          </article>
        }
      </div>
    } @else {
      <div class="card">
        <app-empty-state
          icon="book"
          title="Sin cursos asignados"
          description="Tu salon aun no tiene cursos configurados."
        />
      </div>
    }
  `,
})
export class StudentCoursesPage implements OnInit {
  private readonly service = inject(AcademicService);

  protected readonly loading = signal(true);
  protected readonly courses = signal<CourseAssignmentResponse[]>([]);

  ngOnInit(): void {
    this.service.myStudentCourses().subscribe({
      next: (response) => {
        this.courses.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
