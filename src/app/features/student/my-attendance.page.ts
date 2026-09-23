import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AcademicService } from '../../core/api/academic.service';
import { AttendanceService } from '../../core/api/attendance.service';
import { CourseAssignmentResponse } from '../../core/models/academic.models';
import { StudentAttendanceResponse } from '../../core/models/attendance.models';
import { StatusBadge } from '../../shared/components/status-badge';
import { ATTENDANCE_STATUS } from '../../shared/labels';
import { EmptyState } from '../../shared/ui/empty-state';
import { PageHeader } from '../../shared/ui/page-header';
import { Spinner } from '../../shared/ui/spinner';

@Component({
  selector: 'app-student-attendance-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, StatusBadge, Spinner, EmptyState, FormsModule, DatePipe],
  template: `
    <app-page-header title="Mis asistencias" subtitle="Registro tomado por tus docentes">
      <select class="field-control w-auto min-w-52" [(ngModel)]="courseFilter" (ngModelChange)="load()">
        <option [ngValue]="null">Todos los cursos</option>
        @for (course of courses(); track course.id) {
          <option [ngValue]="course.id">{{ course.courseName }}</option>
        }
      </select>
    </app-page-header>

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando asistencias" /></div>
    } @else if (data(); as attendance) {
      <div class="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="card card-pad">
          <p class="text-sm text-pine-400">Asistencia</p>
          <p class="mt-1 text-3xl font-bold text-pine-900">
            {{ attendance.summary.attendanceRate }}%
          </p>
        </div>
        <div class="card card-pad">
          <p class="text-sm text-pine-400">Presentes</p>
          <p class="mt-1 text-3xl font-bold text-mint-600">{{ attendance.summary.present }}</p>
        </div>
        <div class="card card-pad">
          <p class="text-sm text-pine-400">Tardanzas</p>
          <p class="mt-1 text-3xl font-bold text-sun-700">{{ attendance.summary.late }}</p>
        </div>
        <div class="card card-pad">
          <p class="text-sm text-pine-400">Faltas</p>
          <p class="mt-1 text-3xl font-bold text-blush-700">{{ attendance.summary.absent }}</p>
        </div>
      </div>

      <section class="card overflow-hidden">
        @if (attendance.records.length) {
          <div class="overflow-x-auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Hora</th>
                  <th>Curso</th>
                  <th>Estado</th>
                  <th>Observacion</th>
                </tr>
              </thead>
              <tbody>
                @for (record of attendance.records; track record.recordId) {
                  <tr>
                    <td class="whitespace-nowrap font-medium text-pine-800">
                      {{ record.sessionDate | date: 'dd/MM/yyyy' }}
                    </td>
                    <td class="whitespace-nowrap">{{ record.startTime }}</td>
                    <td>{{ record.courseName }}</td>
                    <td>
                      <app-status-badge
                        [label]="statusOf(record.status).label"
                        [tone]="statusOf(record.status).tone"
                      />
                    </td>
                    <td class="text-pine-400">
                      @if (record.minutesLate) {
                        {{ record.minutesLate }} min tarde
                      } @else {
                        {{ record.remarks || '-' }}
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <app-empty-state
            icon="clipboard"
            title="Sin registros"
            description="Aun no se han tomado asistencias para este filtro."
          />
        }
      </section>
    }
  `,
})
export class StudentAttendancePage implements OnInit {
  private readonly attendance = inject(AttendanceService);
  private readonly academic = inject(AcademicService);

  protected readonly loading = signal(true);
  protected readonly data = signal<StudentAttendanceResponse | null>(null);
  protected readonly courses = signal<CourseAssignmentResponse[]>([]);
  protected courseFilter: number | null = null;

  ngOnInit(): void {
    this.academic.myStudentCourses().subscribe({
      next: (courses) => this.courses.set(courses),
      error: () => undefined,
    });
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.attendance.myAttendance(this.courseFilter ?? undefined).subscribe({
      next: (response) => {
        this.data.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected statusOf(status: keyof typeof ATTENDANCE_STATUS) {
    return ATTENDANCE_STATUS[status];
  }
}
