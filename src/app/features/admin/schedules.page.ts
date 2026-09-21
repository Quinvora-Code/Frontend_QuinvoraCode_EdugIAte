import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AcademicService } from '../../core/api/academic.service';
import { ScheduleService } from '../../core/api/schedule.service';
import { errorMessageOf } from '../../core/http/error.interceptor';
import {
  CourseAssignmentResponse,
  DayOfWeek,
  ScheduleSlotRequest,
  ScheduleSlotResponse,
  SectionResponse,
  WeeklyScheduleResponse,
} from '../../core/models/academic.models';
import { ToastService } from '../../core/ui/toast.service';
import { DAYS } from '../../shared/labels';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Modal } from '../../shared/ui/modal';
import { PageHeader } from '../../shared/ui/page-header';
import { Spinner } from '../../shared/ui/spinner';

@Component({
  selector: 'app-schedules-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Modal, Icon, Spinner, EmptyState, FormsModule],
  template: `
    <app-page-header title="Horarios" subtitle="Bloques de clase por salon">
      <select
        class="field-control w-auto min-w-56"
        [(ngModel)]="selectedSection"
        (ngModelChange)="load()"
      >
        @for (section of sections(); track section.id) {
          <option [ngValue]="section.id">{{ section.displayName }}</option>
        }
      </select>
      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-xl bg-navy-800 px-4 py-2 text-sm font-semibold
          text-white transition hover:bg-navy-900 disabled:cursor-not-allowed disabled:opacity-50"
        [disabled]="!assignments().length"
        (click)="openForm()"
      >
        <app-icon name="plus" [size]="16" />
        Nuevo bloque
      </button>
    </app-page-header>

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando horario" /></div>
    } @else if (!assignments().length) {
      <div class="card">
        <app-empty-state
          icon="book"
          title="Salon sin cursos"
          description="Asigna cursos al salon antes de configurar su horario."
        />
      </div>
    } @else if (schedule(); as data) {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        @for (day of data.days; track day.dayOfWeek) {
          <section class="card overflow-hidden">
            <header class="border-b border-navy-50 bg-navy-50/60 px-4 py-2.5">
              <h3 class="text-sm font-semibold text-navy-700">{{ day.label }}</h3>
            </header>
            <div class="space-y-2 p-3">
              @for (slot of day.slots; track slot.id) {
                <article class="rounded-xl border border-navy-100 px-3 py-2.5">
                  <div class="flex items-start justify-between gap-2">
                    <p class="text-[11px] font-semibold text-navy-400">
                      {{ slot.startTime }} - {{ slot.endTime }}
                    </p>
                    <div class="flex gap-0.5">
                      <button
                        type="button"
                        class="rounded p-1 text-navy-400 transition hover:bg-navy-50
                          hover:text-navy-700"
                        (click)="openForm(slot)"
                        aria-label="Editar bloque"
                      >
                        <app-icon name="pencil" [size]="13" />
                      </button>
                      <button
                        type="button"
                        class="rounded p-1 text-navy-400 transition hover:bg-blush-100
                          hover:text-blush-600"
                        (click)="remove(slot)"
                        aria-label="Eliminar bloque"
                      >
                        <app-icon name="trash" [size]="13" />
                      </button>
                    </div>
                  </div>
                  <p class="mt-0.5 text-sm font-semibold leading-snug text-navy-900">
                    {{ slot.courseName }}
                  </p>
                  <p class="mt-0.5 text-xs text-navy-400">{{ slot.teacherName }}</p>
                </article>
              } @empty {
                <p class="px-1 py-6 text-center text-xs text-navy-300">Sin bloques</p>
              }
            </div>
          </section>
        }
      </div>
    }

    @if (formOpen()) {
      <app-modal
        [title]="editing() ? 'Editar bloque horario' : 'Nuevo bloque horario'"
        (closed)="formOpen.set(false)"
      >
        <div class="space-y-4">
          <div>
            <label class="field-label" for="courseAssignmentId">Curso</label>
            <select
              id="courseAssignmentId"
              class="field-control"
              [(ngModel)]="draft.courseAssignmentId"
            >
              @for (assignment of assignments(); track assignment.id) {
                <option [ngValue]="assignment.id">
                  {{ assignment.courseName }} · {{ assignment.teacherName }}
                </option>
              }
            </select>
          </div>

          <div>
            <label class="field-label" for="dayOfWeek">Dia</label>
            <select id="dayOfWeek" class="field-control" [(ngModel)]="draft.dayOfWeek">
              @for (day of days; track day.value) {
                <option [ngValue]="day.value">{{ day.label }}</option>
              }
            </select>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="field-label" for="startTime">Hora de inicio</label>
              <input id="startTime" type="time" class="field-control" [(ngModel)]="draft.startTime" />
            </div>
            <div>
              <label class="field-label" for="endTime">Hora de fin</label>
              <input id="endTime" type="time" class="field-control" [(ngModel)]="draft.endTime" />
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="field-label" for="room">Aula</label>
              <input id="room" type="text" class="field-control" [(ngModel)]="draft.room" />
            </div>
            <div>
              <label class="field-label" for="floor">Piso</label>
              <input id="floor" type="text" class="field-control" [(ngModel)]="draft.floor" />
            </div>
          </div>

          <p class="rounded-xl bg-navy-50 px-4 py-3 text-xs text-navy-500">
            El sistema valida que ni el salon ni el docente tengan otra clase en ese horario.
          </p>
        </div>

        <div modalFooter class="flex gap-2">
          <button
            type="button"
            class="rounded-xl border border-navy-200 px-4 py-2 text-sm font-semibold text-navy-600
              transition hover:bg-navy-50"
            (click)="formOpen.set(false)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="rounded-xl bg-navy-800 px-4 py-2 text-sm font-semibold text-white transition
              hover:bg-navy-900"
            (click)="save()"
          >
            Guardar
          </button>
        </div>
      </app-modal>
    }
  `,
})
export class SchedulesPage implements OnInit {
  private readonly scheduleService = inject(ScheduleService);
  private readonly academic = inject(AcademicService);
  private readonly toast = inject(ToastService);

  protected readonly days = DAYS;
  protected readonly loading = signal(true);
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<ScheduleSlotResponse | null>(null);
  protected readonly sections = signal<SectionResponse[]>([]);
  protected readonly assignments = signal<CourseAssignmentResponse[]>([]);
  protected readonly schedule = signal<WeeklyScheduleResponse | null>(null);

  protected selectedSection: number | null = null;
  protected draft: ScheduleSlotRequest = this.emptyDraft();

  ngOnInit(): void {
    this.academic.sections().subscribe({
      next: (sections) => {
        this.sections.set(sections);
        this.selectedSection = sections[0]?.id ?? null;
        this.load();
      },
      error: () => this.loading.set(false),
    });
  }

  protected load(): void {
    if (!this.selectedSection) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.academic.sectionCourseAssignments(this.selectedSection).subscribe({
      next: (assignments) => this.assignments.set(assignments),
      error: () => this.assignments.set([]),
    });
    this.scheduleService.bySection(this.selectedSection).subscribe({
      next: (response) => {
        this.schedule.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected openForm(slot?: ScheduleSlotResponse): void {
    this.editing.set(slot ?? null);
    this.draft = slot
      ? {
          courseAssignmentId: slot.courseAssignmentId,
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
          room: slot.room ?? '',
          floor: slot.floor ?? '',
        }
      : this.emptyDraft();
    this.formOpen.set(true);
  }

  protected save(): void {
    const editing = this.editing();
    const request$ = editing
      ? this.scheduleService.updateSlot(editing.id, this.draft)
      : this.scheduleService.createSlot(this.draft);

    request$.subscribe({
      next: () => {
        this.formOpen.set(false);
        this.toast.success(editing ? 'Bloque actualizado' : 'Bloque creado');
        this.load();
      },
      error: (error: unknown) => this.toast.error(errorMessageOf(error)),
    });
  }

  protected remove(slot: ScheduleSlotResponse): void {
    this.scheduleService.deleteSlot(slot.id).subscribe({
      next: () => {
        this.toast.success('Bloque eliminado');
        this.load();
      },
      error: (error: unknown) => this.toast.error(errorMessageOf(error)),
    });
  }

  private emptyDraft(): ScheduleSlotRequest {
    return {
      courseAssignmentId: this.assignments()[0]?.id ?? 0,
      dayOfWeek: 'MONDAY' as DayOfWeek,
      startTime: '08:00',
      endTime: '09:30',
      room: '',
      floor: '',
    };
  }
}
