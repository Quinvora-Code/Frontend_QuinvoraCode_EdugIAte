import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AcademicService } from '../../core/api/academic.service';
import { PeopleService } from '../../core/api/people.service';
import { SectionResponse } from '../../core/models/academic.models';
import { EnrollmentResponse, StudentResponse } from '../../core/models/people.models';
import { AlertsService } from '../../core/ui/alerts.service';
import { StatusBadge } from '../../shared/components/status-badge';
import { ENROLLMENT_STATUS } from '../../shared/labels';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Modal } from '../../shared/ui/modal';
import { PageHeader } from '../../shared/ui/page-header';
import { Spinner } from '../../shared/ui/spinner';

@Component({
  selector: 'app-enrollments-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, StatusBadge, Modal, Icon, Spinner, EmptyState, FormsModule, DatePipe],
  template: `
    <app-page-header title="Matriculas" subtitle="Alumnos matriculados por salon">
      <select
        class="field-control w-auto min-w-56"
        [(ngModel)]="selectedSection"
        (ngModelChange)="load()"
      >
        @for (section of sections(); track section.id) {
          <option [ngValue]="section.id">
            {{ section.displayName }} ({{ section.enrolledCount }}/{{ section.capacity }})
          </option>
        }
      </select>
      <button
        type="button"
        class="btn btn-primary"
        [disabled]="!selectedSection"
        (click)="openEnroll()"
      >
        <app-icon name="plus" [size]="16" />
        Matricular alumno
      </button>
    </app-page-header>

    <section class="card overflow-hidden">
      @if (loading()) {
        <div class="flex justify-center py-16"><app-spinner label="Cargando matriculas" /></div>
      } @else if (enrollments().length) {
        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th class="w-10">#</th>
                <th>Alumno</th>
                <th>Codigo</th>
                <th>Fecha de matricula</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (item of enrollments(); track item.id; let i = $index) {
                <tr>
                  <td class="text-navy-300">{{ i + 1 }}</td>
                  <td class="whitespace-nowrap font-medium text-navy-800">{{ item.studentName }}</td>
                  <td class="font-mono text-xs text-navy-500">{{ item.studentCode }}</td>
                  <td class="text-sm">{{ item.enrollmentDate | date: 'd MMM y' }}</td>
                  <td>
                    <app-status-badge [label]="statusOf(item).label" [tone]="statusOf(item).tone" />
                  </td>
                  <td class="text-right">
                    <button
                      type="button"
                      class="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-navy-600
                        transition hover:bg-navy-50"
                      (click)="openTransfer(item)"
                    >
                      Trasladar
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <app-empty-state
          icon="file-text"
          title="Sin matriculas"
          description="Este salon aun no tiene alumnos matriculados."
        />
      }
    </section>

    @if (enrollOpen()) {
      <app-modal
        title="Matricular alumno"
        subtitle="Busca al alumno por nombre, codigo o documento"
        (closed)="enrollOpen.set(false)"
      >
        <div class="space-y-4">
          <input
            type="search"
            class="field-control"
            placeholder="Escribe para buscar"
            [(ngModel)]="studentSearch"
            (ngModelChange)="searchStudents()"
          />

          <div class="max-h-72 space-y-1.5 overflow-y-auto">
            @for (student of candidates(); track student.id) {
              <button
                type="button"
                class="flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5
                  text-left transition"
                [class]="
                  selectedStudent()?.id === student.id
                    ? 'border-navy-400 bg-navy-50'
                    : 'border-navy-100 hover:bg-navy-50'
                "
                (click)="selectedStudent.set(student)"
              >
                <span class="min-w-0">
                  <span class="block truncate text-sm font-medium text-navy-800">
                    {{ student.person.listingName }}
                  </span>
                  <span class="block text-xs text-navy-400">
                    {{ student.studentCode }} · {{ student.sectionName || 'Sin matricula' }}
                  </span>
                </span>
                @if (selectedStudent()?.id === student.id) {
                  <app-icon name="check-circle" [size]="18" />
                }
              </button>
            } @empty {
              <p class="py-8 text-center text-sm text-navy-300">
                {{ studentSearch ? 'Sin resultados' : 'Escribe para buscar alumnos' }}
              </p>
            }
          </div>
        </div>

        <div modalFooter class="flex gap-2">
          <button
            type="button"
            class="btn btn-secondary"
            (click)="enrollOpen.set(false)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-primary"
            [class.is-busy]="saving()"
            [disabled]="saving()"
            (click)="enroll()"
          >
            Matricular
          </button>
        </div>
      </app-modal>
    }

    @if (transferring(); as target) {
      <app-modal
        title="Trasladar alumno"
        [subtitle]="target.studentName"
        (closed)="transferring.set(null)"
      >
        <div>
          <label class="field-label" for="targetSection">Nuevo salon</label>
          <select id="targetSection" class="field-control" [(ngModel)]="transferSection">
            @for (section of sections(); track section.id) {
              <option [ngValue]="section.id">
                {{ section.displayName }} ({{ section.enrolledCount }}/{{ section.capacity }})
              </option>
            }
          </select>
        </div>

        <div modalFooter class="flex gap-2">
          <button
            type="button"
            class="btn btn-secondary"
            (click)="transferring.set(null)"
          >
            Cancelar
          </button>
          <button
            type="button"
            class="btn btn-primary"
            [class.is-busy]="saving()"
            [disabled]="saving()"
            (click)="transfer()"
          >
            Trasladar
          </button>
        </div>
      </app-modal>
    }
  `,
})
export class EnrollmentsPage implements OnInit {
  private readonly people = inject(PeopleService);
  private readonly academic = inject(AcademicService);
  private readonly alerts = inject(AlertsService);

  protected readonly saving = signal(false);

  protected readonly loading = signal(true);
  protected readonly enrollOpen = signal(false);
  protected readonly sections = signal<SectionResponse[]>([]);
  protected readonly enrollments = signal<EnrollmentResponse[]>([]);
  protected readonly candidates = signal<StudentResponse[]>([]);
  protected readonly selectedStudent = signal<StudentResponse | null>(null);
  protected readonly transferring = signal<EnrollmentResponse | null>(null);

  protected selectedSection: number | null = null;
  protected transferSection: number | null = null;
  protected studentSearch = '';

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
    this.people.enrollmentsBySection(this.selectedSection).subscribe({
      next: (items) => {
        this.enrollments.set(items);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected openEnroll(): void {
    this.studentSearch = '';
    this.candidates.set([]);
    this.selectedStudent.set(null);
    this.enrollOpen.set(true);
  }

  protected searchStudents(): void {
    if (this.studentSearch.trim().length < 2) {
      this.candidates.set([]);
      return;
    }
    this.people
      .students({ page: 0, size: 10, search: this.studentSearch.trim(), status: 'ACTIVE' })
      .subscribe({
        next: (response) => this.candidates.set(response.content),
        error: () => this.candidates.set([]),
      });
  }

  protected async enroll(): Promise<void> {
    const student = this.selectedStudent();
    const sectionId = this.selectedSection;
    if (!student || !sectionId) {
      await this.alerts.warning('Selecciona un alumno', 'Busca y elige al alumno que deseas matricular.');
      return;
    }
    const result = await this.alerts.run({
      title: 'Matricular alumno',
      text: `${student.person.fullName} sera matriculado en ${this.sectionLabel(sectionId)}.`,
      confirmText: 'Si, matricular',
      action: () => this.people.enroll(student.id, sectionId),
      successTitle: 'Alumno matriculado',
      busy: this.saving,
    });
    if (result) {
      this.enrollOpen.set(false);
      this.refresh();
    }
  }

  protected openTransfer(item: EnrollmentResponse): void {
    this.transferring.set(item);
    this.transferSection = this.selectedSection;
  }

  protected async transfer(): Promise<void> {
    const target = this.transferring();
    const sectionId = this.transferSection;
    if (!target || !sectionId) {
      return;
    }
    if (sectionId === target.sectionId) {
      await this.alerts.warning('Mismo salon', 'Elige un salon distinto al actual.');
      return;
    }
    const result = await this.alerts.run({
      title: 'Trasladar alumno',
      text: `${target.studentName} pasara de ${target.sectionName} a ${this.sectionLabel(sectionId)}.`,
      confirmText: 'Si, trasladar',
      tone: 'warning',
      action: () => this.people.transfer(target.studentId, sectionId),
      successTitle: 'Alumno trasladado',
      busy: this.saving,
    });
    if (result) {
      this.transferring.set(null);
      this.refresh();
    }
  }

  private sectionLabel(sectionId: number): string {
    return this.sections().find((section) => section.id === sectionId)?.displayName ?? 'el salon elegido';
  }

  protected statusOf(item: EnrollmentResponse) {
    return ENROLLMENT_STATUS[item.status];
  }

  private refresh(): void {
    this.academic.sections().subscribe({ next: (sections) => this.sections.set(sections) });
    this.load();
  }
}
