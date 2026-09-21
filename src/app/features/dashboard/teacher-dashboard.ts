import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../core/api/dashboard.service';
import { TeacherDashboardResponse } from '../../core/models/dashboard.models';
import { ClassState } from '../../core/models/attendance.models';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Spinner } from '../../shared/ui/spinner';
import { AnnouncementsPanel } from './announcements-panel';
import { StatCard } from './stat-card';

const STATE_STYLES: Record<ClassState, { card: string; label: string }> = {
  REALIZADO: { card: 'bg-lime-200 text-lime-700', label: 'Realizado' },
  EN_CURSO: { card: 'bg-sun-200 text-sun-900', label: 'En curso' },
  POR_EMPEZAR: { card: 'bg-lilac-200 text-lilac-700', label: 'Por empezar' },
};

@Component({
  selector: 'app-teacher-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatCard, AnnouncementsPanel, Icon, Spinner, EmptyState, RouterLink, DatePipe],
  template: `
    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando tu panel" /></div>
    } @else if (data(); as dashboard) {
      <header class="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-navy-900">Dashboard</h1>
          <p class="mt-1 text-sm text-navy-400">
            {{ dashboard.assignedCourses }} cursos · {{ dashboard.assignedSections }} salones ·
            {{ dashboard.totalStudents }} alumnos
          </p>
        </div>
        <p class="text-sm font-medium text-navy-500">{{ today | date: 'EEEE, d MMM y' }}</p>
      </header>

      <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div class="space-y-5">
          <div class="grid gap-4 sm:grid-cols-3">
            <app-stat-card
              label="Trabajos publicados"
              toneName="sun"
              [value]="pad(dashboard.publishedAssignments)"
              [hint]="dashboard.draftAssignments + ' en borrador'"
            />
            <app-stat-card
              label="Por revisar"
              toneName="blush"
              [value]="pad(dashboard.submissionsPendingReview)"
              hint="Entregas recibidas"
            />
            <app-stat-card
              label="Asistencias"
              toneName="steel"
              [value]="pad(dashboard.pendingAttendanceSessions)"
              hint="Pendientes de hoy"
            />
          </div>

          <section class="card card-pad">
            <div class="mb-4 flex items-center justify-between">
              <h2 class="text-base font-semibold text-navy-900">Clases de hoy</h2>
              <a
                routerLink="/docente/asistencia"
                class="text-xs font-medium text-navy-500 hover:text-navy-800"
              >
                Ir a asistencia
              </a>
            </div>

            @if (dashboard.todayClasses.length) {
              <ul class="space-y-2.5">
                @for (item of dashboard.todayClasses; track item.scheduleSlotId) {
                  <li
                    class="flex items-center justify-between gap-4 rounded-xl px-4 py-3"
                    [class]="styleOf(item.state).card"
                  >
                    <div class="min-w-0">
                      <p class="text-[11px] font-medium opacity-70">
                        {{ item.floor || item.room || 'Aula por asignar' }}
                      </p>
                      <p class="truncate text-sm font-semibold">{{ item.courseName }}</p>
                      <p class="text-xs opacity-80">{{ item.sectionName }}</p>
                    </div>
                    <div class="shrink-0 text-right">
                      <p class="text-sm font-semibold">{{ item.startTime }}</p>
                      <p class="text-[11px] font-medium opacity-80">
                        {{ item.attendanceTaken ? 'Asistencia tomada' : 'Sin asistencia' }}
                      </p>
                    </div>
                  </li>
                }
              </ul>
            } @else {
              <app-empty-state
                icon="calendar"
                title="Sin clases hoy"
                description="No tienes bloques programados para este dia."
              />
            }
          </section>
        </div>

        <div class="space-y-5">
          <app-announcements-panel
            [announcements]="dashboard.announcements"
            link="/docente/anuncios"
          />

          <section class="card">
            <header class="px-5 py-4">
              <h2 class="text-base font-semibold text-navy-900">Accesos rapidos</h2>
            </header>
            <div class="px-5 pb-5">
              @for (shortcut of shortcuts; track shortcut.path) {
                <a
                  [routerLink]="shortcut.path"
                  class="flex items-center gap-3 border-t border-navy-50 py-3 transition
                    first:border-t-0 hover:opacity-80"
                >
                  <span class="rounded-lg bg-navy-50 p-1.5 text-navy-600">
                    <app-icon [name]="shortcut.icon" [size]="16" />
                  </span>
                  <span class="flex-1 text-sm font-medium text-navy-700">{{ shortcut.label }}</span>
                  <app-icon name="chevron-right" [size]="14" />
                </a>
              }
            </div>
          </section>
        </div>
      </div>
    }
  `,
})
export class TeacherDashboard implements OnInit {
  private readonly service = inject(DashboardService);

  protected readonly today = new Date();
  protected readonly loading = signal(true);
  protected readonly data = signal<TeacherDashboardResponse | null>(null);

  protected readonly shortcuts = [
    { path: '/docente/trabajos', icon: 'folder', label: 'Crear un trabajo' },
    { path: '/docente/asistencia', icon: 'user-check', label: 'Registrar asistencia' },
    { path: '/docente/anuncios', icon: 'megaphone', label: 'Publicar un anuncio' },
    { path: '/docente/horario', icon: 'calendar', label: 'Ver mi horario' },
  ];

  ngOnInit(): void {
    this.service.teacher().subscribe({
      next: (response) => {
        this.data.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected pad(value: number): string {
    return value < 10 ? `0${value}` : String(value);
  }

  protected styleOf(state: ClassState) {
    return STATE_STYLES[state];
  }
}
