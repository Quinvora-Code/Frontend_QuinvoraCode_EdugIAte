import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../core/api/dashboard.service';
import { AdminDashboardResponse } from '../../core/models/dashboard.models';
import { Icon } from '../../shared/ui/icon';
import { Spinner } from '../../shared/ui/spinner';
import { AnnouncementsPanel } from './announcements-panel';
import { StatCard } from './stat-card';

@Component({
  selector: 'app-admin-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatCard, AnnouncementsPanel, Icon, Spinner, RouterLink, DatePipe],
  template: `
    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando indicadores" /></div>
    } @else if (data(); as dashboard) {
      <header class="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-navy-900">Dashboard</h1>
          <p class="mt-1 text-sm text-navy-400">
            Anio academico {{ dashboard.academicYear }} ·
            <span class="font-medium">{{ statusLabel(dashboard.academicYearStatus) }}</span>
          </p>
        </div>
        <p class="text-sm font-medium text-navy-500">{{ today | date: 'EEEE, d MMM y' }}</p>
      </header>

      <div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div class="space-y-5">
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <app-stat-card
              label="Alumnos activos"
              toneName="sun"
              [value]="dashboard.activeStudents"
              [hint]="dashboard.inactiveStudents + ' inactivos'"
            />
            <app-stat-card
              label="Docentes"
              toneName="lilac"
              [value]="dashboard.activeTeachers"
              hint="En actividad"
            />
            <app-stat-card
              label="Salones"
              toneName="steel"
              [value]="dashboard.sections"
              [hint]="dashboard.enrollments + ' matriculas'"
            />
            <app-stat-card
              label="Cursos"
              toneName="lime"
              [value]="dashboard.activeCourses"
              hint="En el catalogo"
            />
          </div>

          <section class="card">
            <header class="flex items-center justify-between px-5 py-4">
              <h2 class="text-base font-semibold text-navy-900">Ocupacion de salones</h2>
              <a
                routerLink="/admin/salones"
                class="text-xs font-medium text-navy-500 hover:text-navy-800"
              >
                Gestionar salones
              </a>
            </header>
            <div class="space-y-4 px-5 pb-5">
              @for (section of dashboard.sectionOccupancy; track section.sectionId) {
                <div>
                  <div class="mb-1.5 flex items-center justify-between text-sm">
                    <span class="font-medium text-navy-700">{{ section.sectionName }}</span>
                    <span class="text-navy-400">
                      {{ section.enrolled }}/{{ section.capacity }} ({{ section.occupancyRate }}%)
                    </span>
                  </div>
                  <div class="h-2 overflow-hidden rounded-full bg-navy-50">
                    <div
                      class="h-full rounded-full bg-navy-500 transition-all"
                      [style.width.%]="min(section.occupancyRate, 100)"
                    ></div>
                  </div>
                </div>
              } @empty {
                <p class="py-8 text-center text-sm text-navy-300">
                  Aun no hay salones registrados para este anio
                </p>
              }
            </div>
          </section>
        </div>

        <div class="space-y-5">
          <app-announcements-panel
            [announcements]="dashboard.announcements"
            link="/admin/anuncios"
          />

          <section class="card">
            <header class="px-5 py-4">
              <h2 class="text-base font-semibold text-navy-900">Gestion rapida</h2>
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

          <section class="card card-pad">
            <p class="text-sm font-medium text-navy-500">Usuarios en el sistema</p>
            <p class="mt-1.5 text-3xl font-bold text-navy-900">{{ dashboard.usersTotal }}</p>
          </section>
        </div>
      </div>
    }
  `,
})
export class AdminDashboard implements OnInit {
  private readonly service = inject(DashboardService);

  protected readonly today = new Date();
  protected readonly loading = signal(true);
  protected readonly data = signal<AdminDashboardResponse | null>(null);

  protected readonly shortcuts = [
    { path: '/admin/alumnos', icon: 'users', label: 'Registrar un alumno' },
    { path: '/admin/matriculas', icon: 'file-text', label: 'Matricular alumnos' },
    { path: '/admin/horarios', icon: 'clock', label: 'Configurar horarios' },
    { path: '/admin/promociones', icon: 'arrow-up', label: 'Promover un salon' },
  ];

  ngOnInit(): void {
    this.service.admin().subscribe({
      next: (response) => {
        this.data.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected min(value: number, max: number): number {
    return Math.min(value, max);
  }

  protected statusLabel(status: string): string {
    const labels: Record<string, string> = {
      PLANNING: 'En planificacion',
      ACTIVE: 'Activo',
      CLOSED: 'Cerrado',
    };
    return labels[status] ?? status;
  }
}
