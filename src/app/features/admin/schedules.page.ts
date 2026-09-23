import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AcademicService } from '../../core/api/academic.service';
import { ScheduleService } from '../../core/api/schedule.service';
import {
  CourseAssignmentResponse,
  DayOfWeek,
  ScheduleSlotRequest,
  ScheduleSlotResponse,
  SectionResponse,
  WeeklyScheduleResponse,
} from '../../core/models/academic.models';
import { AlertsService } from '../../core/ui/alerts.service';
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
        class="btn btn-primary"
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
            <header class="border-b border-pine-50 bg-pine-50/60 px-4 py-2.5">
              <h3 class="text-sm font-semibold text-pine-700">{{ day.label }}</h3>
            </header>
            <div class="space-y-2 p-3">
              @for (slot of day.slots; track slot.id) {
                <article class="rounded-xl border border-pine-100 px-3 py-2.5">
                  <div class="flex items-start justify-between gap-2">
                    <p class="text-[11px] font-semibold text-pine-400">
                      {{ slot.startTime }} - {{ slot.endTime }}
                    </p>
                    <div class="flex gap-0.5">
                      <button
                        type="button"
                        class="rounded p-1 text-pine-400 transition hover:bg-pine-50
                          hover:text-pine-700"
                        (click)="openForm(slot)"
                        aria-label="Editar bloque"
                      >
                        <app-icon name="pencil" [size]="13" />
                      </button>
                      <button
                        type="button"
                        class="rounded p-1 text-pine-400 transition hover:bg-blush-100
                          hover:text-blush-600"
                        [disabled]="acting()"
                        (click)="remove(slot)"
                        aria-label="Eliminar bloque"
                      >
                        <app-icon name="trash" [size]="13" />
                      </button>
                    </div>
                  </div>
                  <p class="mt-0.5 text-sm font-semibold leading-snug text-pine-900">
                    {{ slot.courseName }}
                  </p>
                  <p class="mt-0.5 text-xs text-pine-400">{{ slot.teacherName }}</p>
                </article>
              } @empty {
                <p class="px-1 py-6 text-center text-xs text-pine-300">Sin bloques</p>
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

          <p class="rounded-xl bg-pine-50 px-4 py-3 text-xs text-pine-500">
            El sistema valida que ni el salon ni el docente tengan otra clase en ese horario.
          </p>
        </div>

        <div modalFooter class="flex gap-2">
          <button
            type="button"
            class="btn btn-secondary"
            (click)="formOpen.set(false)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-primary"
            [class.is-busy]="saving()"
            [disabled]="saving()"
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
  private readonly alerts = inject(AlertsService);

  protected readonly saving = signal(false);
  protected readonly acting = signal(false);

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

  protected async save(): Promise<void> {
    const editing = this.editing();
    const draft = { ...this.draft };
    if (!draft.courseAssignmentId || !draft.startTime || !draft.endTime) {
      await this.alerts.warning('Faltan datos', 'Selecciona el curso y el horario del bloque.');
      return;
    }
    if (draft.endTime <= draft.startTime) {
      await this.alerts.warning('Horario invalido', 'La hora de fin debe ser posterior a la de inicio.');
      return;
    }
    const course = this.assignments().find((item) => item.id === draft.courseAssignmentId);
    const day = DAYS.find((item) => item.value === draft.dayOfWeek)?.label ?? '';
    const result = await this.alerts.run({
      title: editing ? 'Guardar bloque' : 'Registrar bloque',
      text: `${course?.courseName ?? 'Curso'} · ${day} ${draft.startTime} - ${draft.endTime}`,
      confirmText: editing ? 'Si, guardar' : 'Si, registrar',
      action: () =>
        editing ? this.scheduleService.updateSlot(editing.id, draft) : this.scheduleService.createSlot(draft),
      successTitle: editing ? 'Bloque actualizado' : 'Bloque registrado',
      busy: this.saving,
    });
    if (result) {
      this.formOpen.set(false);
      this.load();
    }
  }

  protected async remove(slot: ScheduleSlotResponse): Promise<void> {
    const result = await this.alerts.run({
      title: 'Eliminar bloque',
      text: `${slot.courseName} · ${slot.dayLabel} ${slot.startTime} - ${slot.endTime}`,
      confirmText: 'Si, eliminar',
      tone: 'danger',
      action: () => this.scheduleService.deleteSlot(slot.id),
      successTitle: 'Bloque eliminado',
      busy: this.acting,
    });
    if (result) {
      this.load();
    }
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
