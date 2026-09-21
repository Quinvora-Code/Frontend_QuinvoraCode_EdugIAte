import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PeopleService } from '../../core/api/people.service';
import { SessionStore } from '../../core/auth/session.store';
import { StudentResponse, TeacherResponse } from '../../core/models/people.models';
import { Avatar } from '../../shared/ui/avatar';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Spinner } from '../../shared/ui/spinner';

interface DetailItem {
  label: string;
  value: string;
}

@Component({
  selector: 'app-profile-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Avatar, Icon, Spinner, RouterLink],
  template: `
    <app-page-header title="Mi perfil" subtitle="Datos registrados por la institucion">
      <a
        routerLink="/cambiar-password"
        class="inline-flex items-center gap-2 rounded-xl border border-navy-200 px-3.5 py-2 text-sm
          font-semibold text-navy-600 transition hover:bg-navy-50"
      >
        <app-icon name="lock" [size]="16" />
        Cambiar contrasenia
      </a>
    </app-page-header>

    @if (loading()) {
      <div class="flex justify-center py-20"><app-spinner label="Cargando perfil" /></div>
    } @else {
      <div class="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <section class="card card-pad text-center">
          <div class="flex justify-center">
            <app-avatar [name]="user()?.fullName ?? ''" [photoUrl]="user()?.photoUrl" [size]="96" />
          </div>
          <h2 class="mt-4 text-lg font-semibold text-navy-900">{{ user()?.fullName }}</h2>
          <p class="mt-0.5 text-sm text-navy-400">{{ user()?.roleName }}</p>
          <span class="chip mt-3 bg-navy-50 text-navy-600" title="Usuario de acceso">
            <app-icon name="user" [size]="14" />
            {{ user()?.username }}
          </span>
        </section>

        <section class="card">
          <header class="border-b border-navy-100 px-5 py-4">
            <h2 class="text-base font-semibold text-navy-900">Datos personales</h2>
          </header>
          <dl class="grid gap-x-8 gap-y-4 px-5 py-5 sm:grid-cols-2">
            @for (item of details(); track item.label) {
              <div>
                <dt class="text-xs font-medium uppercase tracking-wide text-navy-400">
                  {{ item.label }}
                </dt>
                <dd class="mt-1 text-sm font-medium text-navy-800">{{ item.value }}</dd>
              </div>
            }
          </dl>
          <p class="border-t border-navy-50 px-5 py-3 text-xs text-navy-300">
            Si algun dato es incorrecto, solicita la correccion en secretaria.
          </p>
        </section>
      </div>
    }
  `,
})
export class ProfilePage implements OnInit {
  private readonly session = inject(SessionStore);
  private readonly people = inject(PeopleService);

  protected readonly user = this.session.user;
  protected readonly loading = signal(true);
  protected readonly details = signal<DetailItem[]>([]);

  ngOnInit(): void {
    const role = this.session.role();
    if (role === 'ESTUDIANTE') {
      this.people.myStudentProfile().subscribe({
        next: (student) => this.applyStudent(student),
        error: () => this.applyBasics(),
      });
      return;
    }
    if (role === 'DOCENTE') {
      this.people.myTeacherProfile().subscribe({
        next: (teacher) => this.applyTeacher(teacher),
        error: () => this.applyBasics(),
      });
      return;
    }
    this.applyBasics();
  }

  private applyBasics(): void {
    const user = this.user();
    this.details.set([
      { label: 'Nombre completo', value: user?.fullName ?? '-' },
      { label: 'Usuario', value: user?.username ?? '-' },
      { label: 'Rol', value: user?.roleName ?? '-' },
      { label: 'Correo', value: user?.email ?? 'No registrado' },
    ]);
    this.loading.set(false);
  }

  private applyStudent(student: StudentResponse): void {
    const person = student.person;
    this.details.set([
      { label: 'Codigo de alumno', value: student.studentCode },
      { label: 'Documento', value: `${person.documentType} ${person.documentNumber}` },
      { label: 'Salon', value: student.sectionName ?? 'Sin matricula activa' },
      { label: 'Anio academico', value: student.academicYear ? String(student.academicYear) : '-' },
      { label: 'Fecha de nacimiento', value: person.birthDate ?? 'No registrada' },
      { label: 'Telefono', value: person.phone ?? 'No registrado' },
      { label: 'Correo', value: person.email ?? 'No registrado' },
      { label: 'Direccion', value: person.address ?? 'No registrada' },
      { label: 'Apoderado', value: student.guardianName ?? 'No registrado' },
      { label: 'Telefono del apoderado', value: student.guardianPhone ?? 'No registrado' },
    ]);
    this.loading.set(false);
  }

  private applyTeacher(teacher: TeacherResponse): void {
    const person = teacher.person;
    this.details.set([
      { label: 'Codigo de docente', value: teacher.teacherCode },
      { label: 'Documento', value: `${person.documentType} ${person.documentNumber}` },
      { label: 'Especialidad', value: teacher.specialty ?? 'No registrada' },
      { label: 'Cursos asignados', value: String(teacher.assignedCourses) },
      { label: 'Fecha de ingreso', value: teacher.hireDate ?? 'No registrada' },
      { label: 'Telefono', value: person.phone ?? 'No registrado' },
      { label: 'Correo', value: person.email ?? 'No registrado' },
      { label: 'Direccion', value: person.address ?? 'No registrada' },
    ]);
    this.loading.set(false);
  }
}
