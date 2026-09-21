import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AcademicService } from '../../core/api/academic.service';
import { CourseAssignmentResponse } from '../../core/models/academic.models';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Spinner } from '../../shared/ui/spinner';

interface SectionGroup {
  sectionId: number;
  sectionName: string;
  courses: CourseAssignmentResponse[];
}

@Component({
  selector: 'app-teacher-courses-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Icon, Spinner, EmptyState, RouterLink],
  template: `
    <app-page-header title="Mis cursos" subtitle="Cursos y salones a tu cargo este anio" />

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando cursos" /></div>
    } @else if (groups().length) {
      <div class="space-y-5">
        @for (group of groups(); track group.sectionId) {
          <section class="card">
            <header class="flex items-center justify-between border-b border-navy-50 px-5 py-3.5">
              <h2 class="text-sm font-semibold text-navy-800">{{ group.sectionName }}</h2>
              <span class="chip bg-navy-50 text-navy-500">
                {{ group.courses.length }} curso(s)
              </span>
            </header>
            <div class="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
              @for (course of group.courses; track course.id) {
                <article class="rounded-xl border border-navy-100 px-4 py-3.5">
                  <p class="text-[11px] font-semibold uppercase tracking-wide text-navy-300">
                    {{ course.courseCode }}
                  </p>
                  <h3 class="mt-0.5 text-sm font-semibold leading-snug text-navy-900">
                    {{ course.courseName }}
                  </h3>
                  <p class="mt-1 text-xs text-navy-400">
                    {{ course.weeklyHours }} horas semanales
                  </p>
                  <div class="mt-3 flex gap-2">
                    <a
                      routerLink="/docente/trabajos"
                      [queryParams]="{ courseAssignmentId: course.id }"
                      class="inline-flex items-center gap-1.5 rounded-lg bg-navy-50 px-2.5 py-1.5
                        text-xs font-semibold text-navy-600 transition hover:bg-navy-100"
                    >
                      <app-icon name="folder" [size]="14" />
                      Trabajos
                    </a>
                    <a
                      routerLink="/docente/asistencia"
                      class="inline-flex items-center gap-1.5 rounded-lg bg-navy-50 px-2.5 py-1.5
                        text-xs font-semibold text-navy-600 transition hover:bg-navy-100"
                    >
                      <app-icon name="user-check" [size]="14" />
                      Asistencia
                    </a>
                  </div>
                </article>
              }
            </div>
          </section>
        }
      </div>
    } @else {
      <div class="card">
        <app-empty-state
          icon="book"
          title="Sin cursos asignados"
          description="Secretaria aun no te asigna cursos para este anio academico."
        />
      </div>
    }
  `,
})
export class TeacherCoursesPage implements OnInit {
  private readonly service = inject(AcademicService);

  protected readonly loading = signal(true);
  protected readonly courses = signal<CourseAssignmentResponse[]>([]);

  protected readonly groups = computed<SectionGroup[]>(() => {
    const map = new Map<number, SectionGroup>();
    for (const course of this.courses()) {
      const existing = map.get(course.sectionId);
      if (existing) {
        existing.courses.push(course);
      } else {
        map.set(course.sectionId, {
          sectionId: course.sectionId,
          sectionName: course.sectionName,
          courses: [course],
        });
      }
    }
    return [...map.values()];
  });

  ngOnInit(): void {
    this.service.myCourseAssignments().subscribe({
      next: (response) => {
        this.courses.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
