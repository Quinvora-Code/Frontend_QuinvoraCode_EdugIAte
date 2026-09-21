import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ScheduleService } from '../../core/api/schedule.service';
import { WeeklyScheduleResponse } from '../../core/models/academic.models';
import { ScheduleWeek } from '../../shared/components/schedule-week';
import { PageHeader } from '../../shared/ui/page-header';
import { Spinner } from '../../shared/ui/spinner';

@Component({
  selector: 'app-teacher-schedule-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, ScheduleWeek, Spinner],
  template: `
    <app-page-header
      title="Mi horario de dictado"
      [subtitle]="schedule() ? 'Anio academico ' + schedule()!.academicYear : ''"
    />

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando horario" /></div>
    } @else if (schedule(); as data) {
      <app-schedule-week [schedule]="data" [showTeacher]="false" />
    }
  `,
})
export class TeacherSchedulePage implements OnInit {
  private readonly service = inject(ScheduleService);

  protected readonly loading = signal(true);
  protected readonly schedule = signal<WeeklyScheduleResponse | null>(null);

  ngOnInit(): void {
    this.service.myTeacherSchedule().subscribe({
      next: (response) => {
        this.schedule.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
