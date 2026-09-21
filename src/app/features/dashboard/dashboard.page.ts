import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SessionStore } from '../../core/auth/session.store';
import { AdminDashboard } from './admin-dashboard';
import { StudentDashboard } from './student-dashboard';
import { TeacherDashboard } from './teacher-dashboard';

@Component({
  selector: 'app-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StudentDashboard, TeacherDashboard, AdminDashboard],
  template: `
    @switch (role()) {
      @case ('ESTUDIANTE') {
        <app-student-dashboard />
      }
      @case ('DOCENTE') {
        <app-teacher-dashboard />
      }
      @default {
        <app-admin-dashboard />
      }
    }
  `,
})
export class DashboardPage {
  private readonly session = inject(SessionStore);

  protected readonly role = this.session.role;
}
