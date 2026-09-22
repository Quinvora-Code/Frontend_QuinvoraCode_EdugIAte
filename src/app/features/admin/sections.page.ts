import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AcademicService } from '../../core/api/academic.service';
import { PeopleService } from '../../core/api/people.service';
import {
  AcademicYearResponse,
  GradeResponse,
  SectionRequest,
  SectionResponse,
  Shift,
} from '../../core/models/academic.models';
import { TeacherResponse } from '../../core/models/people.models';
import { AlertsService } from '../../core/ui/alerts.service';
import { SHIFT_LABELS } from '../../shared/labels';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Modal } from '../../shared/ui/modal';
import { PageHeader } from '../../shared/ui/page-header';
import { Spinner } from '../../shared/ui/spinner';

const SHIFTS: Shift[] = ['MANANA', 'TARDE', 'NOCHE'];

@Component({
  selector: 'app-sections-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Modal, Icon, Spinner, EmptyState, FormsModule],
  template: `
    <app-page-header title="Salones" subtitle="Grados y secciones por anio academico">
      <select class="field-control w-auto min-w-40" [(ngModel)]="selectedYear" (ngModelChange)="load()">
        @for (year of years(); track year.id) {
          <option [ngValue]="year.id">{{ year.year }}</option>
        }
      </select>
      <button
        type="button"
        class="btn btn-primary"
        (click)="openForm()"
      >
        <app-icon name="plus" [size]="16" />
        Nuevo salon
      </button>
    </app-page-header>

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando salones" /></div>
    } @else if (sections().length) {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        @for (section of sections(); track section.id) {
          <article class="card card-pad">
            <div class="flex items-start justify-between gap-3">
              <div>
                <h2 class="text-lg font-semibold text-navy-900">{{ section.displayName }}</h2>
                <p class="mt-0.5 text-xs text-navy-400">
                  {{ section.room || 'Aula sin asignar' }}
                  @if (section.floor) {
                    · {{ section.floor }}
                  }
                  · {{ shiftLabel(section.shift) }}
                </p>
              </div>
              <div class="flex gap-1">
                <button
                  type="button"
                  class="btn-icon"
                  (click)="openForm(section)"
                  aria-label="Editar salon"
                >
                  <app-icon name="pencil" [size]="16" />
                </button>
                <button
                  type="button"
                  class="rounded-lg p-1.5 transition"
                  [class]="
                    section.active
                      ? 'text-blush-600 hover:bg-blush-100'
                      : 'text-mint-600 hover:bg-mint-100'
                  "
                  [disabled]="acting()"
                  (click)="toggle(section)"
                  [attr.aria-label]="section.active ? 'Desactivar' : 'Activar'"
                >
                  <app-icon [name]="section.active ? 'x' : 'check-circle'" [size]="16" />
                </button>
              </div>
            </div>

            <div class="mt-4">
              <div class="mb-1.5 flex items-center justify-between text-xs">
                <span class="font-medium text-navy-500">Matriculados</span>
                <span class="text-navy-400">
                  {{ section.enrolledCount }}/{{ section.capacity }}
                </span>
              </div>
              <div class="h-2 overflow-hidden rounded-full bg-navy-50">
                <div
                  class="h-full rounded-full bg-navy-500"
                  [style.width.%]="occupancy(section)"
                ></div>
              </div>
            </div>

            <p class="mt-4 border-t border-navy-50 pt-3 text-xs text-navy-400">
              Tutor: <span class="font-medium text-navy-600">{{ section.tutorName || 'Sin asignar' }}</span>
            </p>
          </article>
        }
      </div>
    } @else {
      <div class="card">
        <app-empty-state
          icon="grid"
          title="Sin salones"
          description="Crea los salones de este anio academico."
        />
      </div>
    }

    @if (formOpen()) {
      <app-modal
        [title]="editing() ? 'Editar salon' : 'Nuevo salon'"
        (closed)="formOpen.set(false)"
      >
        <div class="space-y-4">
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="field-label" for="gradeId">Grado</label>
              <select id="gradeId" class="field-control" [(ngModel)]="draft.gradeId">
                @for (grade of grades(); track grade.id) {
                  <option [ngValue]="grade.id">{{ grade.name }}</option>
                }
              </select>
            </div>
            <div>
              <label class="field-label" for="name">Seccion</label>
              <input
                id="name"
                type="text"
                maxlength="10"
                class="field-control uppercase"
                placeholder="A"
                [(ngModel)]="draft.name"
              />
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="field-label" for="capacity">Capacidad</label>
              <input
                id="capacity"
                type="number"
                min="1"
                max="60"
                class="field-control"
                [(ngModel)]="draft.capacity"
              />
            </div>
            <div>
              <label class="field-label" for="shift">Turno</label>
              <select id="shift" class="field-control" [(ngModel)]="draft.shift">
                @for (option of shifts; track option) {
                  <option [ngValue]="option">{{ shiftLabel(option) }}</option>
                }
              </select>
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

          <div>
            <label class="field-label" for="tutor">Tutor</label>
            <select id="tutor" class="field-control" [(ngModel)]="draft.tutorTeacherId">
              <option [ngValue]="null">Sin tutor asignado</option>
              @for (teacher of teachers(); track teacher.id) {
                <option [ngValue]="teacher.id">{{ teacher.person.fullName }}</option>
              }
            </select>
          </div>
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
export class SectionsPage implements OnInit {
  private readonly academic = inject(AcademicService);
  private readonly people = inject(PeopleService);
  private readonly alerts = inject(AlertsService);

  protected readonly shifts = SHIFTS;
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly acting = signal(false);
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<SectionResponse | null>(null);
  protected readonly sections = signal<SectionResponse[]>([]);
  protected readonly years = signal<AcademicYearResponse[]>([]);
  protected readonly grades = signal<GradeResponse[]>([]);
  protected readonly teachers = signal<TeacherResponse[]>([]);

  protected selectedYear: number | null = null;
  protected draft: SectionRequest = this.emptyDraft();

  ngOnInit(): void {
    this.academic.grades().subscribe({ next: (grades) => this.grades.set(grades) });
    this.people.activeTeachers().subscribe({ next: (teachers) => this.teachers.set(teachers) });
    this.academic.academicYears().subscribe({
      next: (years) => {
        this.years.set(years);
        this.selectedYear =
          years.find((year) => year.status === 'ACTIVE')?.id ?? years[0]?.id ?? null;
        this.load();
      },
      error: () => this.loading.set(false),
    });
  }

  protected load(): void {
    if (!this.selectedYear) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.academic.sections(this.selectedYear, false).subscribe({
      next: (sections) => {
        this.sections.set(sections);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected openForm(section?: SectionResponse): void {
    this.editing.set(section ?? null);
    this.draft = section
      ? {
          academicYearId: section.academicYearId,
          gradeId: section.gradeId,
          name: section.name,
          capacity: section.capacity,
          room: section.room ?? '',
          floor: section.floor ?? '',
          shift: section.shift,
          tutorTeacherId: section.tutorTeacherId ?? null,
        }
      : this.emptyDraft();
    this.formOpen.set(true);
  }

  protected async save(): Promise<void> {
    const payload: SectionRequest = {
      ...this.draft,
      academicYearId: this.selectedYear ?? this.draft.academicYearId,
      name: this.draft.name.trim().toUpperCase(),
    };
    if (!payload.name) {
      await this.alerts.warning('Faltan datos', 'Ingresa el nombre del salon.');
      return;
    }
    const editing = this.editing();
    const result = await this.alerts.run({
      title: editing ? 'Guardar cambios' : 'Registrar salon',
      text: editing ? `Se actualizara el salon ${payload.name}.` : `Se creara el salon ${payload.name}.`,
      confirmText: editing ? 'Si, guardar' : 'Si, registrar',
      action: () =>
        editing ? this.academic.updateSection(editing.id, payload) : this.academic.createSection(payload),
      successTitle: editing ? 'Salon actualizado' : 'Salon registrado',
      busy: this.saving,
    });
    if (result) {
      this.formOpen.set(false);
      this.load();
    }
  }

  protected async toggle(section: SectionResponse): Promise<void> {
    const deactivate = section.active;
    const result = await this.alerts.run({
      title: deactivate ? 'Desactivar salon' : 'Activar salon',
      text: deactivate
        ? `El salon ${section.name} dejara de aceptar matriculas y horarios nuevos.`
        : `El salon ${section.name} volvera a estar disponible.`,
      confirmText: deactivate ? 'Si, desactivar' : 'Si, activar',
      tone: deactivate ? 'danger' : 'success',
      action: () => this.academic.changeSectionStatus(section.id, !section.active),
      successTitle: deactivate ? 'Salon desactivado' : 'Salon activado',
      busy: this.acting,
    });
    if (result) {
      this.load();
    }
  }

  protected occupancy(section: SectionResponse): number {
    return section.capacity === 0
      ? 0
      : Math.min(100, Math.round((section.enrolledCount / section.capacity) * 100));
  }

  protected shiftLabel(shift: Shift): string {
    return SHIFT_LABELS[shift];
  }

  private emptyDraft(): SectionRequest {
    return {
      academicYearId: this.selectedYear ?? 0,
      gradeId: this.grades()[0]?.id ?? 0,
      name: 'A',
      capacity: 30,
      room: '',
      floor: '',
      shift: 'MANANA',
      tutorTeacherId: null,
    };
  }
}
