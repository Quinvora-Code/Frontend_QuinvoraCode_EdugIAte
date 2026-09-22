import { Routes } from '@angular/router';
import { authGuard, guestGuard, moduleGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage),
    title: 'Iniciar sesion · I.E CMCR',
  },
  {
    path: 'cambiar-password',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/auth/change-password.page').then((m) => m.ChangePasswordPage),
    title: 'Cambiar contrasenia · I.E CMCR',
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage),
        title: 'Dashboard · I.E CMCR',
      },
      {
        path: 'perfil',
        loadComponent: () => import('./features/profile/profile.page').then((m) => m.ProfilePage),
        title: 'Mi perfil · I.E CMCR',
      },
      {
        path: 'notificaciones',
        loadComponent: () =>
          import('./features/notifications/notifications.page').then((m) => m.NotificationsPage),
        title: 'Notificaciones · I.E CMCR',
      },
      {
        path: 'alumno/trabajos',
        canActivate: [moduleGuard('STUDENT_ASSIGNMENTS')],
        loadComponent: () =>
          import('./features/student/my-assignments.page').then((m) => m.StudentAssignmentsPage),
        title: 'Mis trabajos · I.E CMCR',
      },
      {
        path: 'alumno/trabajos/:assignmentId',
        canActivate: [moduleGuard('STUDENT_ASSIGNMENTS')],
        loadComponent: () =>
          import('./features/student/assignment-detail.page').then(
            (m) => m.StudentAssignmentDetailPage,
          ),
        title: 'Detalle del trabajo · I.E CMCR',
      },
      {
        path: 'alumno/horario',
        canActivate: [moduleGuard('STUDENT_SCHEDULE')],
        loadComponent: () =>
          import('./features/student/my-schedule.page').then((m) => m.StudentSchedulePage),
        title: 'Mi horario · I.E CMCR',
      },
      {
        path: 'alumno/cursos',
        canActivate: [moduleGuard('STUDENT_COURSES')],
        loadComponent: () =>
          import('./features/student/my-courses.page').then((m) => m.StudentCoursesPage),
        title: 'Mis cursos · I.E CMCR',
      },
      {
        path: 'alumno/anuncios',
        canActivate: [moduleGuard('STUDENT_ANNOUNCEMENTS')],
        loadComponent: () =>
          import('./features/announcements/feed.page').then((m) => m.AnnouncementsFeedPage),
        title: 'Mis anuncios · I.E CMCR',
      },
      {
        path: 'alumno/asistencias',
        canActivate: [moduleGuard('STUDENT_ATTENDANCE')],
        loadComponent: () =>
          import('./features/student/my-attendance.page').then((m) => m.StudentAttendancePage),
        title: 'Mis asistencias · I.E CMCR',
      },
      {
        path: 'docente/trabajos',
        canActivate: [moduleGuard('TEACHER_ASSIGNMENTS')],
        loadComponent: () =>
          import('./features/teacher/assignments.page').then((m) => m.TeacherAssignmentsPage),
        title: 'Trabajos · I.E CMCR',
      },
      {
        path: 'docente/trabajos/:assignmentId',
        canActivate: [moduleGuard('TEACHER_ASSIGNMENTS')],
        loadComponent: () =>
          import('./features/teacher/assignment-detail.page').then(
            (m) => m.TeacherAssignmentDetailPage,
          ),
        title: 'Detalle del trabajo · I.E CMCR',
      },
      {
        path: 'docente/asistencia',
        canActivate: [moduleGuard('TEACHER_ATTENDANCE')],
        loadComponent: () =>
          import('./features/teacher/attendance.page').then((m) => m.TeacherAttendancePage),
        title: 'Asistencia · I.E CMCR',
      },
      {
        path: 'docente/anuncios',
        canActivate: [moduleGuard('TEACHER_ANNOUNCEMENTS')],
        loadComponent: () =>
          import('./features/announcements/manage.page').then((m) => m.AnnouncementsManagePage),
        title: 'Anuncios · I.E CMCR',
      },
      {
        path: 'docente/horario',
        canActivate: [moduleGuard('TEACHER_SCHEDULE')],
        loadComponent: () =>
          import('./features/teacher/my-schedule.page').then((m) => m.TeacherSchedulePage),
        title: 'Mi horario · I.E CMCR',
      },
      {
        path: 'docente/cursos',
        canActivate: [moduleGuard('TEACHER_COURSES')],
        loadComponent: () =>
          import('./features/teacher/my-courses.page').then((m) => m.TeacherCoursesPage),
        title: 'Mis cursos · I.E CMCR',
      },
      {
        path: 'admin/alumnos',
        canActivate: [moduleGuard('ADMIN_STUDENTS')],
        loadComponent: () =>
          import('./features/admin/students.page').then((m) => m.StudentsPage),
        title: 'Alumnos · I.E CMCR',
      },
      {
        path: 'admin/docentes',
        canActivate: [moduleGuard('ADMIN_TEACHERS')],
        loadComponent: () =>
          import('./features/admin/teachers.page').then((m) => m.TeachersPage),
        title: 'Docentes · I.E CMCR',
      },
      {
        path: 'admin/matriculas',
        canActivate: [moduleGuard('ADMIN_ENROLLMENTS')],
        loadComponent: () =>
          import('./features/admin/enrollments.page').then((m) => m.EnrollmentsPage),
        title: 'Matriculas · I.E CMCR',
      },
      {
        path: 'admin/promociones',
        canActivate: [moduleGuard('ADMIN_PROMOTIONS')],
        loadComponent: () =>
          import('./features/admin/promotions.page').then((m) => m.PromotionsPage),
        title: 'Promocion de salones · I.E CMCR',
      },
      {
        path: 'admin/salones',
        canActivate: [moduleGuard('ADMIN_SECTIONS')],
        loadComponent: () => import('./features/admin/sections.page').then((m) => m.SectionsPage),
        title: 'Salones · I.E CMCR',
      },
      {
        path: 'admin/cursos',
        canActivate: [moduleGuard('ADMIN_COURSES')],
        loadComponent: () => import('./features/admin/courses.page').then((m) => m.CoursesPage),
        title: 'Cursos · I.E CMCR',
      },
      {
        path: 'admin/horarios',
        canActivate: [moduleGuard('ADMIN_SCHEDULES')],
        loadComponent: () => import('./features/admin/schedules.page').then((m) => m.SchedulesPage),
        title: 'Horarios · I.E CMCR',
      },
      {
        path: 'admin/anuncios',
        canActivate: [moduleGuard('ADMIN_ANNOUNCEMENTS')],
        loadComponent: () =>
          import('./features/announcements/manage.page').then((m) => m.AnnouncementsManagePage),
        title: 'Anuncios · I.E CMCR',
      },
      {
        path: 'admin/anios-academicos',
        canActivate: [moduleGuard('ADMIN_ACADEMIC_YEARS')],
        loadComponent: () =>
          import('./features/admin/academic-years.page').then((m) => m.AcademicYearsPage),
        title: 'Anios academicos · I.E CMCR',
      },
      {
        path: 'admin/config-asistencias',
        canActivate: [moduleGuard('ADMIN_ATTENDANCE_SETTINGS')],
        loadComponent: () =>
          import('./features/admin/attendance-settings.page').then((m) => m.AttendanceSettingsPage),
        title: 'Configuracion de asistencias · I.E CMCR',
      },
      {
        path: 'docente/reportes',
        canActivate: [moduleGuard('TEACHER_REPORTS')],
        loadComponent: () => import('./features/admin/reports.page').then((m) => m.ReportsPage),
        title: 'Informes · I.E CMCR',
      },
      {
        path: 'admin/reportes',
        canActivate: [moduleGuard('ADMIN_REPORTS')],
        loadComponent: () => import('./features/admin/reports.page').then((m) => m.ReportsPage),
        title: 'Informes · I.E CMCR',
      },
      {
        path: 'direccion/usuarios',
        canActivate: [moduleGuard('ADMIN_USERS')],
        loadComponent: () => import('./features/direction/users.page').then((m) => m.UsersPage),
        title: 'Usuarios · I.E CMCR',
      },
      {
        path: 'direccion/accesos',
        canActivate: [moduleGuard('ADMIN_ACCESS_CONTROL')],
        loadComponent: () =>
          import('./features/direction/access-control.page').then((m) => m.AccessControlPage),
        title: 'Control de accesos · I.E CMCR',
      },
      {
        path: 'direccion/auditoria',
        canActivate: [moduleGuard('ADMIN_AUDIT')],
        loadComponent: () => import('./features/direction/audit.page').then((m) => m.AuditPage),
        title: 'Auditoria · I.E CMCR',
      },
      {
        path: 'sin-acceso',
        loadComponent: () =>
          import('./features/errors/not-authorized.page').then((m) => m.NotAuthorizedPage),
        title: 'Sin acceso · I.E CMCR',
      },
      {
        path: '**',
        loadComponent: () => import('./features/errors/not-found.page').then((m) => m.NotFoundPage),
        title: 'No encontrado · I.E CMCR',
      },
    ],
  },
];
