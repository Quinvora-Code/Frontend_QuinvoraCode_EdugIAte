import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../core/api/dashboard.service';
import { StudentDashboardResponse } from '../../core/models/dashboard.models';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Spinner } from '../../shared/ui/spinner';
import { AnnouncementsPanel } from './announcements-panel';
import { StatCard } from './stat-card';

const SLOT_TONES = ['bg-lilac-200 text-lilac-700', 'bg-lime-200 text-lime-700', 'bg-blush-100 text-blush-700'];

@Component({
  selector: 'app-student-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatCard, AnnouncementsPanel, Icon, Spinner, EmptyState, RouterLink, DatePipe, DecimalPipe],
  template: `
    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando tu panel" /></div>
    } @else if (data(); as dashboard) {
      <header class="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-navy-900">Dashboard</h1>
          <p class="mt-1 text-sm text-navy-400">
            {{ dashboard.sectionName }} · Anio academico {{ dashboard.academicYear }}
          </p>
        </div>
        <p class="text-sm font-medium text-navy-500">{{ today | date: 'EEEE, d MMM y' }}</p>
      </header>

      <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div class="space-y-5">
          <div class="grid gap-4 sm:grid-cols-3">
            <app-stat-card
              label="Total de tareas"
              toneName="sun"
              [value]="pad(dashboard.totalAssignments)"
              [hint]="dashboard.pendingAssignments + ' pendientes'"
            />
            <app-stat-card
              label="Asistencia"
              toneName="blush"
              [value]="dashboard.attendance.attendanceRate + '%'"
              [hint]="dashboard.attendance.absenceRate + '% faltas'"
            />
            <app-stat-card
              label="Aprobados"
              toneName="steel"
              [value]="pad(dashboard.approvedCount)"
              [hint]="dashboard.failedCount + ' desaprobados'"
            />
          </div>

          <section class="card card-pad">
            <div class="mb-4 flex items-center justify-between">
              <h2 class="text-base font-semibold text-navy-900">Clases de hoy</h2>
              <a
                routerLink="/alumno/horario"
                class="text-xs font-medium text-navy-500 hover:text-navy-800"
              >
                Ver horario
              </a>
            </div>

            @if (dashboard.todayClasses.length) {
              <ul class="space-y-2.5">
                @for (slot of dashboard.todayClasses; track slot.id; let i = $index) {
                  <li
                    class="flex items-center justify-between gap-4 rounded-xl px-4 py-3"
                    [class]="toneFor(i)"
                  >
                    <div class="min-w-0">
                      <p class="text-[11px] font-medium opacity-70">
                        {{ slot.floor || slot.room || 'Aula por asignar' }}
                      </p>
                      <p class="truncate text-sm font-semibold">{{ slot.courseName }}</p>
                      <p class="text-xs opacity-80">{{ slot.teacherName }}</p>
                    </div>
                    <p class="shrink-0 text-sm font-semibold">{{ slot.startTime }}</p>
                  </li>
                }
              </ul>
            } @else {
              <app-empty-state
                icon="calendar"
                title="Sin clases programadas"
                description="Hoy no tienes clases en tu horario."
              />
            }
          </section>
        </div>

        <div class="space-y-5">
          <app-announcements-panel
            [announcements]="dashboard.announcements"
            link="/alumno/anuncios"
          />

          <section class="card">
            <header class="flex items-center justify-between px-5 py-4">
              <h2 class="text-base font-semibold text-navy-900">Proximas entregas</h2>
              <a
                routerLink="/alumno/trabajos"
                class="text-xs font-medium text-navy-500 hover:text-navy-800"
              >
                Ver todo
              </a>
            </header>
            <div class="px-5 pb-5">
              @for (item of dashboard.upcomingAssignments; track item.id) {
                <a
                  routerLink="/alumno/trabajos"
                  class="flex items-start gap-3 border-t border-navy-50 py-3 first:border-t-0"
                >
                  <span class="mt-0.5 rounded-lg bg-sun-100 p-1.5 text-sun-700">
                    <app-icon name="check-square" [size]="16" />
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-sm font-medium text-navy-800">
                      {{ item.title }}
                    </span>
                    <span class="mt-0.5 block text-xs text-navy-400">
                      {{ item.courseName }} · vence {{ item.dueDate | date: 'd MMM, h:mm a' }}
                    </span>
                  </span>
                </a>
              } @empty {
                <p class="border-t border-navy-50 py-8 text-center text-sm text-navy-300">
                  Sin entregas proximas
                </p>
              }
            </div>
          </section>

          @if (dashboard.averageScore !== undefined && dashboard.averageScore !== null) {
            <section class="card card-pad">
              <p class="text-sm font-medium text-navy-500">Promedio de trabajos calificados</p>
              <p class="mt-1.5 text-3xl font-bold text-navy-900">
                {{ dashboard.averageScore | number: '1.1-2' }}
              </p>
            </section>
          }
        </div>
      </div>
    }
  `,
})
export class StudentDashboard implements OnInit {
  private readonly service = inject(DashboardService);

  protected readonly today = new Date();
  protected readonly loading = signal(true);
  protected readonly data = signal<StudentDashboardResponse | null>(null);

  ngOnInit(): void {
    this.service.student().subscribe({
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

  protected toneFor(index: number): string {
    return SLOT_TONES[index % SLOT_TONES.length];
  }
}
