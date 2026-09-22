import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { PeopleService } from '../../core/api/people.service';
import { TeacherResponse, TeacherStatus } from '../../core/models/people.models';
import { PageResponse, emptyPage } from '../../core/models/api.models';
import { AlertsService } from '../../core/ui/alerts.service';
import { PersonFields } from '../../shared/components/person-fields';
import { StatusBadge } from '../../shared/components/status-badge';
import { TEACHER_STATUS } from '../../shared/labels';
import { EmptyState } from '../../shared/ui/empty-state';
import { Icon } from '../../shared/ui/icon';
import { Modal } from '../../shared/ui/modal';
import { PageHeader } from '../../shared/ui/page-header';
import { Paginator } from '../../shared/ui/paginator';
import { Spinner } from '../../shared/ui/spinner';

@Component({
  selector: 'app-teachers-page',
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
    <app-page-header title="Docentes" subtitle="Plana docente y cursos a su cargo">
      <input
        type="search"
        class="field-control w-auto min-w-56"
        placeholder="Buscar por nombre o especialidad"
        [(ngModel)]="search"
        (ngModelChange)="load(0)"
      />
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
        Nuevo docente
      </button>
    </app-page-header>

    <section class="card overflow-hidden">
      @if (loading()) {
        <div class="flex justify-center py-16"><app-spinner label="Cargando docentes" /></div>
      } @else if (page().content.length) {
        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>Codigo</th>
                <th>Docente</th>
                <th>Especialidad</th>
                <th>Cursos</th>
                <th>Usuario</th>
                <th>Estado</th>
                <th class="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (teacher of page().content; track teacher.id) {
                <tr>
                  <td class="font-mono text-xs font-semibold text-navy-500">
                    {{ teacher.teacherCode }}
                  </td>
                  <td class="whitespace-nowrap">
                    <p class="font-medium text-navy-800">{{ teacher.person.listingName }}</p>
                    <p class="text-xs text-navy-400">{{ teacher.person.documentNumber }}</p>
                  </td>
                  <td class="text-sm">{{ teacher.specialty || '-' }}</td>
                  <td class="text-sm">{{ teacher.assignedCourses }}</td>
                  <td class="text-sm text-navy-500">{{ teacher.username || '-' }}</td>
                  <td>
                    <app-status-badge
                      [label]="statusOf(teacher).label"
                      [tone]="statusOf(teacher).tone"
                    />
                  </td>
                  <td>
                    <div class="flex justify-end gap-1">
                      <button
                        type="button"
                        class="btn-icon"
                        (click)="openForm(teacher)"
                        aria-label="Editar"
                      >
                        <app-icon name="pencil" [size]="16" />
                      </button>
                      <button
                        type="button"
                        class="rounded-lg p-1.5 transition"
                        [class]="
                          teacher.status === 'ACTIVE'
                            ? 'text-blush-600 hover:bg-blush-100'
                            : 'text-mint-600 hover:bg-mint-100'
                        "
                        [disabled]="acting()"
                        (click)="toggle(teacher)"
                        [attr.aria-label]="teacher.status === 'ACTIVE' ? 'Desactivar' : 'Activar'"
                      >
                        <app-icon
                          [name]="teacher.status === 'ACTIVE' ? 'x' : 'check-circle'"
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
          title="Sin docentes"
          description="Registra al primer docente de la institucion."
        />
      }
    </section>

    @if (formOpen()) {
      <app-modal
        [title]="editing() ? 'Editar docente' : 'Nuevo docente'"
        widthClass="sm:max-w-3xl"
        (closed)="formOpen.set(false)"
      >
        <form [formGroup]="form" class="space-y-6">
          <app-person-fields [group]="personGroup" />

          <div class="border-t border-navy-100 pt-5">
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="field-label" for="specialty">Especialidad</label>
                <input id="specialty" type="text" class="field-control" formControlName="specialty" />
              </div>
              <div>
                <label class="field-label" for="hireDate">Fecha de ingreso</label>
                <input id="hireDate" type="date" class="field-control" formControlName="hireDate" />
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
export class TeachersPage implements OnInit {
  private readonly people = inject(PeopleService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly alerts = inject(AlertsService);

  protected readonly loading = signal(true);
  protected readonly acting = signal(false);
  protected readonly saving = signal(false);
  protected readonly formOpen = signal(false);
  protected readonly editing = signal<TeacherResponse | null>(null);
  protected readonly page = signal<PageResponse<TeacherResponse>>(emptyPage());

  protected search = '';
  protected statusFilter: TeacherStatus | null = null;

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
    specialty: [''],
    hireDate: [''],
    createCredentials: [true],
  });

  protected get personGroup() {
    return this.form.controls.person;
  }

  ngOnInit(): void {
    this.load(0);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.people
      .teachers(page, 15, this.search || undefined, this.statusFilter ?? undefined)
      .subscribe({
        next: (response) => {
          this.page.set(response);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected openForm(teacher?: TeacherResponse): void {
    this.editing.set(teacher ?? null);
    this.form.reset({
      person: teacher
        ? {
            documentType: teacher.person.documentType,
            documentNumber: teacher.person.documentNumber,
            firstName: teacher.person.firstName,
            paternalSurname: teacher.person.paternalSurname,
            maternalSurname: teacher.person.maternalSurname ?? '',
            birthDate: teacher.person.birthDate ?? '',
            gender: teacher.person.gender ?? '',
            phone: teacher.person.phone ?? '',
            email: teacher.person.email ?? '',
            address: teacher.person.address ?? '',
          }
        : {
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
      specialty: teacher?.specialty ?? '',
      hireDate: teacher?.hireDate ?? '',
      createCredentials: !teacher,
    });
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
      specialty: value.specialty || null,
      hireDate: value.hireDate || null,
      createCredentials: value.createCredentials,
    };

    const editing = this.editing();
    const fullName = `${payload.person.firstName} ${payload.person.paternalSurname}`.trim();
    const result = await this.alerts.run({
      title: editing ? 'Guardar cambios' : 'Registrar docente',
      text: editing
        ? `Se actualizaran los datos de ${fullName}.`
        : `Se registrara a ${fullName}` +
          (payload.createCredentials ? ' y se le creara una cuenta de acceso.' : '.'),
      confirmText: editing ? 'Si, guardar' : 'Si, registrar',
      action: () =>
        editing ? this.people.updateTeacher(editing.id, payload) : this.people.createTeacher(payload),
      successTitle: editing ? 'Docente actualizado' : 'Docente registrado',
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

  protected async toggle(teacher: TeacherResponse): Promise<void> {
    const status: TeacherStatus = teacher.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const deactivate = status === 'INACTIVE';
    const name = teacher.person.fullName ?? `${teacher.person.firstName} ${teacher.person.paternalSurname}`;
    const result = await this.alerts.run({
      title: deactivate ? 'Desactivar docente' : 'Activar docente',
      text: deactivate
        ? `${name} no podra ingresar al portal mientras este inactivo.`
        : `${name} podra volver a ingresar al portal.`,
      confirmText: deactivate ? 'Si, desactivar' : 'Si, activar',
      tone: deactivate ? 'danger' : 'success',
      action: () => this.people.changeTeacherStatus(teacher.id, status),
      successTitle: deactivate ? 'Docente desactivado' : 'Docente activado',
      busy: this.acting,
    });
    if (result) {
      this.load(this.page().page);
    }
  }

  protected statusOf(teacher: TeacherResponse) {
    return TEACHER_STATUS[teacher.status];
  }
}
