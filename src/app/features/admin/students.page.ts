import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AcademicService } from '../../core/api/academic.service';
import { PeopleService } from '../../core/api/people.service';
import { SectionResponse } from '../../core/models/academic.models';
import { StudentResponse, StudentStatus } from '../../core/models/people.models';
import { PageResponse, emptyPage } from '../../core/models/api.models';
import { AlertsService } from '../../core/ui/alerts.service';
import { PersonFields } from '../../shared/components/person-fields';
import { StatusBadge } from '../../shared/components/status-badge';
import { STUDENT_STATUS } from '../../shared/labels';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Modal } from '../../shared/ui/modal';
import { PageHeader } from '../../shared/ui/page-header';
import { Paginator } from '../../shared/ui/paginator';
import { Spinner } from '../../shared/ui/spinner';

@Component({
  selector: 'app-students-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    Paginator,
    StatusBadge,
    PersonFields,
    Modal,
    Icon,
    Spinner,
    EmptyState,
    FormsModule,
    ReactiveFormsModule,
  ],
  template: `
    <app-page-header title="Alumnos" subtitle="Registro, matricula y estado de los estudiantes">
      <input
        type="search"
        class="field-control w-auto min-w-56"
        placeholder="Buscar por nombre, codigo o DNI"
        [(ngModel)]="search"
        (ngModelChange)="load(0)"
      />
      <select class="field-control w-auto min-w-48" [(ngModel)]="sectionFilter" (ngModelChange)="load(0)">
        <option [ngValue]="null">Todos los salones</option>
        @for (section of sections(); track section.id) {
          <option [ngValue]="section.id">{{ section.displayName }}</option>
        }
      </select>
      <select class="field-control w-auto min-w-40" [(ngModel)]="statusFilter" (ngModelChange)="load(0)">
        <option [ngValue]="null">Todos</option>
        <option value="ACTIVE">Activos</option>
        <option value="INACTIVE">Inactivos</option>
      </select>
      <button
        type="button"
        class="btn btn-primary"
        (click)="openForm()"
      >
        <app-icon name="plus" [size]="16" />
        Nuevo alumno
      </button>
    </app-page-header>

    <section class="card overflow-hidden">
      @if (loading()) {
        <div class="flex justify-center py-16"><app-spinner label="Cargando alumnos" /></div>
      } @else if (page().content.length) {
        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>Codigo</th>
                <th>Alumno</th>
                <th>Documento</th>
                <th>Salon</th>
                <th>Usuario</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (student of page().content; track student.id) {
                <tr>
                  <td class="font-mono text-xs font-semibold text-navy-500">
                    {{ student.studentCode }}
                  </td>
                  <td class="whitespace-nowrap">
                    <p class="font-medium text-navy-800">{{ student.person.listingName }}</p>
                    @if (student.guardianName) {
                      <p class="text-xs text-navy-400">Apoderado: {{ student.guardianName }}</p>
                    }
                  </td>
                  <td class="text-sm">{{ student.person.documentNumber }}</td>
                  <td class="text-sm">{{ student.sectionName || 'Sin matricula' }}</td>
                  <td class="text-sm text-navy-500">{{ student.username || '-' }}</td>
                  <td>
                    <app-status-badge
                      [label]="statusOf(student).label"
                      [tone]="statusOf(student).tone"
                    />
                  </td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button
                        type="button"
                        class="btn-icon"
                        (click)="openForm(student)"
                        aria-label="Editar"
                      >
                        <app-icon name="pencil" [size]="16" />
                      </button>
                      <button
                        type="button"
                        class="rounded-lg p-1.5 transition"
                        [class]="
                          student.status === 'ACTIVE'
                            ? 'text-blush-600 hover:bg-blush-100'
                            : 'text-mint-600 hover:bg-mint-100'
                        "
                        [disabled]="acting()"
                        (click)="toggle(student)"
                        [attr.aria-label]="student.status === 'ACTIVE' ? 'Desactivar' : 'Activar'"
                      >
                        <app-icon
                          [name]="student.status === 'ACTIVE' ? 'x' : 'check-circle'"
                          [size]="16"
                        />
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-paginator
          [page]="page().page"
          [size]="page().size"
          [totalElements]="page().totalElements"
          [totalPages]="page().totalPages"
          [first]="page().first"
          [last]="page().last"
          (pageChange)="load($event)"
        />
      } @else {
        <app-empty-state
          icon="users"
          title="Sin alumnos"
          description="Registra al primer alumno de la institucion."
        />
      }
    </section>

    @if (formOpen()) {
      <app-modal
        [title]="editing() ? 'Editar alumno' : 'Nuevo alumno'"
        subtitle="Datos personales, apoderado y matricula"
        widthClass="sm:max-w-3xl"
        (closed)="formOpen.set(false)"
      >
        <form [formGroup]="form" class="space-y-6">
          <app-person-fields [group]="personGroup" />

          <div class="border-t border-navy-100 pt-5">
            <h3 class="mb-3 text-sm font-semibold text-navy-800">Apoderado</h3>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="field-label" for="guardianName">Nombre completo</label>
                <input
                  id="guardianName"
                  type="text"
                  class="field-control"
                  formControlName="guardianName"
                />
              </div>
              <div>
                <label class="field-label" for="guardianRelationship">Parentesco</label>
                <input
                  id="guardianRelationship"
                  type="text"
                  class="field-control"
                  formControlName="guardianRelationship"
                />
              </div>
              <div>
                <label class="field-label" for="guardianPhone">Telefono</label>
                <input
                  id="guardianPhone"
                  type="tel"
                  class="field-control"
                  formControlName="guardianPhone"
                />
              </div>
              <div>
                <label class="field-label" for="guardianEmail">Correo</label>
                <input
                  id="guardianEmail"
                  type="email"
                  class="field-control"
                  formControlName="guardianEmail"
                />
              </div>
            </div>
          </div>

          <div class="border-t border-navy-100 pt-5">
            <h3 class="mb-3 text-sm font-semibold text-navy-800">Matricula</h3>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="field-label" for="sectionId">Salon</label>
                <select id="sectionId" class="field-control" formControlName="sectionId">
                  <option [ngValue]="null">Sin matricular</option>
                  @for (section of sections(); track section.id) {
                    <option [ngValue]="section.id">{{ section.displayName }}</option>
                  }
                </select>
              </div>
              <div>
                <label class="field-label" for="admissionDate">Fecha de ingreso</label>
                <input
                  id="admissionDate"
                  type="date"
                  class="field-control"
                  formControlName="admissionDate"
                />
              </div>
            </div>
            @if (!editing()) {
              <label class="mt-4 flex items-center gap-3 text-sm font-medium text-navy-700">
                <input
                  type="checkbox"
                  class="h-4 w-4 accent-navy-700"
                  formControlName="createCredentials"
                />
                Generar usuario y contrasenia inicial
              </label>
            }
          </div>
        </form>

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
export class StudentsPage implements OnInit {
  private readonly people = inject(PeopleService);
  private readonly academic = inject(AcademicService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly alerts = inject(AlertsService);

  protected readonly loading = signal(true);
  protected readonly acting = signal(false);
  protected readonly saving = signal(false);
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<StudentResponse | null>(null);
  protected readonly page = signal<PageResponse<StudentResponse>>(emptyPage());
  protected readonly sections = signal<SectionResponse[]>([]);

  protected search = '';
  protected sectionFilter: number | null = null;
  protected statusFilter: StudentStatus | null = null;

  protected readonly form = this.formBuilder.group({
    person: this.formBuilder.group({
      documentType: ['DNI', [Validators.required]],
      documentNumber: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9]{6,20}$/)]],
      firstName: ['', [Validators.required]],
      paternalSurname: ['', [Validators.required]],
      maternalSurname: [''],
      birthDate: [''],
      gender: [''],
      phone: [''],
      email: [''],
      address: [''],
    }),
    guardianName: [''],
    guardianRelationship: [''],
    guardianPhone: [''],
    guardianEmail: [''],
    sectionId: [null as number | null],
    admissionDate: [''],
    createCredentials: [true],
  });

  protected get personGroup() {
    return this.form.controls.person;
  }

  ngOnInit(): void {
    this.academic.sections().subscribe({ next: (sections) => this.sections.set(sections) });
    this.load(0);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.people
      .students({
        page,
        size: 15,
        search: this.search || undefined,
        status: this.statusFilter ?? undefined,
        sectionId: this.sectionFilter ?? undefined,
      })
      .subscribe({
        next: (response) => {
          this.page.set(response);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected openForm(student?: StudentResponse): void {
    this.editing.set(student ?? null);
    if (student) {
      this.form.reset({
        person: {
          documentType: student.person.documentType,
          documentNumber: student.person.documentNumber,
          firstName: student.person.firstName,
          paternalSurname: student.person.paternalSurname,
          maternalSurname: student.person.maternalSurname ?? '',
          birthDate: student.person.birthDate ?? '',
          gender: student.person.gender ?? '',
          phone: student.person.phone ?? '',
          email: student.person.email ?? '',
          address: student.person.address ?? '',
        },
        guardianName: student.guardianName ?? '',
        guardianRelationship: student.guardianRelationship ?? '',
        guardianPhone: student.guardianPhone ?? '',
        guardianEmail: student.guardianEmail ?? '',
        sectionId: student.sectionId ?? null,
        admissionDate: student.admissionDate ?? '',
        createCredentials: false,
      });
    } else {
      this.form.reset({
        person: {
          documentType: 'DNI',
          documentNumber: '',
          firstName: '',
          paternalSurname: '',
          maternalSurname: '',
          birthDate: '',
          gender: '',
          phone: '',
          email: '',
          address: '',
        },
        guardianName: '',
        guardianRelationship: '',
        guardianPhone: '',
        guardianEmail: '',
        sectionId: null,
        admissionDate: '',
        createCredentials: true,
      });
    }
    this.formOpen.set(true);
  }

  protected async save(): Promise<void> {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      if (this.form.invalid) {
        void this.alerts.warning('Revisa el formulario', 'Completa los campos obligatorios marcados en rojo.');
      }
      return;
    }

    const value = this.form.getRawValue();
    const payload = {
      person: {
        documentType: value.person.documentType as 'DNI',
        documentNumber: value.person.documentNumber ?? '',
        firstName: value.person.firstName ?? '',
        paternalSurname: value.person.paternalSurname ?? '',
        maternalSurname: value.person.maternalSurname || null,
        birthDate: value.person.birthDate || null,
        gender: (value.person.gender || null) as null,
        phone: value.person.phone || null,
        email: value.person.email || null,
        address: value.person.address || null,
      },
      guardianName: value.guardianName || null,
      guardianRelationship: value.guardianRelationship || null,
      guardianPhone: value.guardianPhone || null,
      guardianEmail: value.guardianEmail || null,
      sectionId: value.sectionId,
      admissionDate: value.admissionDate || null,
      createCredentials: value.createCredentials,
    };

    const editing = this.editing();
    const fullName = `${payload.person.firstName} ${payload.person.paternalSurname}`.trim();
    const result = await this.alerts.run({
      title: editing ? 'Guardar cambios' : 'Registrar alumno',
      text: editing
        ? `Se actualizaran los datos de ${fullName}.`
        : `Se registrara a ${fullName}` +
          (payload.createCredentials ? ' y se le creara una cuenta de acceso.' : '.'),
      confirmText: editing ? 'Si, guardar' : 'Si, registrar',
      action: () =>
        editing ? this.people.updateStudent(editing.id, payload) : this.people.createStudent(payload),
      successTitle: editing ? 'Alumno actualizado' : 'Alumno registrado',
      successText: (saved) =>
        !editing && saved.username
          ? `Usuario: ${saved.username}. Debera cambiar su contrasena inicial al ingresar.`
          : undefined,
      persistentSuccess: !editing && !!payload.createCredentials,
      busy: this.saving,
    });
    if (result) {
      this.formOpen.set(false);
      this.load(this.page().page);
    }
  }

  protected async toggle(student: StudentResponse): Promise<void> {
    const status: StudentStatus = student.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const deactivate = status === 'INACTIVE';
    const name = student.person.fullName ?? `${student.person.firstName} ${student.person.paternalSurname}`;
    const result = await this.alerts.run({
      title: deactivate ? 'Desactivar alumno' : 'Activar alumno',
      text: deactivate
        ? `${name} no podra ingresar al portal mientras este inactivo.`
        : `${name} podra volver a ingresar al portal.`,
      confirmText: deactivate ? 'Si, desactivar' : 'Si, activar',
      tone: deactivate ? 'danger' : 'success',
      action: () => this.people.changeStudentStatus(student.id, status),
      successTitle: deactivate ? 'Alumno desactivado' : 'Alumno activado',
      busy: this.acting,
    });
    if (result) {
      this.load(this.page().page);
    }
  }

  protected statusOf(student: StudentResponse) {
    return STUDENT_STATUS[student.status];
  }
}
