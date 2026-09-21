import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AccessService } from '../../core/auth/access.service';
import { AuthService } from '../../core/auth/auth.service';
import { errorMessageOf } from '../../core/http/error.interceptor';
import { Icon } from '../../shared/ui/icon';
import { Spinner } from '../../shared/ui/spinner';

@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, Icon, Spinner],
  template: `
    <div class="grid min-h-dvh lg:grid-cols-2">
      <section
        class="relative hidden flex-col justify-between overflow-hidden bg-navy-900 p-12 text-white
          lg:flex"
      >
        <div
          class="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-navy-700/50 blur-3xl"
        ></div>
        <div
          class="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-navy-800/60 blur-3xl"
        ></div>

        <div class="relative flex items-center gap-3">
          <span
            class="grid h-12 w-12 place-items-center rounded-xl bg-white/10 font-display text-lg
              font-bold text-sun-300"
          >
            CX
          </span>
          <div>
            <p class="font-display text-xl font-bold leading-tight">I.E CMCR</p>
            <p class="text-xs text-navy-200">Carlos Manuel Cox Rose</p>
          </div>
        </div>

        <div class="relative max-w-md">
          <h2 class="font-display text-4xl font-bold leading-tight text-white">
            Portal academico de secundaria
          </h2>
          <p class="mt-4 text-sm leading-relaxed text-navy-200">
            Consulta horarios, trabajos, asistencias y anuncios en un solo lugar. Docentes,
            secretaria y direccion gestionan el anio escolar desde el mismo portal.
          </p>
        </div>

        <ul class="relative space-y-3 text-sm text-navy-200">
          <li class="flex items-center gap-2.5">
            <app-icon name="check-circle" [size]="18" />
            Horarios y cursos siempre actualizados
          </li>
          <li class="flex items-center gap-2.5">
            <app-icon name="check-circle" [size]="18" />
            Entrega de trabajos y cuestionarios en linea
          </li>
          <li class="flex items-center gap-2.5">
            <app-icon name="check-circle" [size]="18" />
            Control de asistencias por clase
          </li>
        </ul>
      </section>

      <section class="flex items-center justify-center bg-canvas px-5 py-12 sm:px-10">
        <div class="w-full max-w-sm">
          <div class="mb-8 flex items-center gap-3 lg:hidden">
            <span
              class="grid h-11 w-11 place-items-center rounded-xl bg-navy-800 font-display text-base
                font-bold text-sun-300"
            >
              CX
            </span>
            <div>
              <p class="font-display text-lg font-bold leading-tight text-navy-900">I.E CMCR</p>
              <p class="text-[11px] text-navy-400">Carlos Manuel Cox Rose</p>
            </div>
          </div>

          <h1 class="text-2xl font-semibold tracking-tight text-navy-900">Iniciar sesion</h1>
          <p class="mt-1.5 text-sm text-navy-400">
            Ingresa con el usuario que te entrego la institucion.
          </p>

          <form class="mt-8 space-y-4" [formGroup]="form" (ngSubmit)="submit()">
            <div>
              <label class="field-label" for="username">Usuario</label>
              <input
                id="username"
                type="text"
                formControlName="username"
                class="field-control"
                [class.field-control-invalid]="invalid('username')"
                autocomplete="username"
                placeholder="tu.usuario"
              />
              @if (invalid('username')) {
                <span class="field-error">Ingresa tu usuario</span>
              }
            </div>

            <div>
              <label class="field-label" for="password">Contrasenia</label>
              <div class="relative">
                <input
                  id="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  class="field-control pr-11"
                  [class.field-control-invalid]="invalid('password')"
                  autocomplete="current-password"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  class="absolute inset-y-0 right-0 grid w-11 place-items-center text-navy-400
                    transition hover:text-navy-700"
                  (click)="showPassword.set(!showPassword())"
                  [attr.aria-label]="showPassword() ? 'Ocultar contrasenia' : 'Mostrar contrasenia'"
                >
                  <app-icon [name]="showPassword() ? 'lock' : 'eye'" [size]="18" />
                </button>
              </div>
              @if (invalid('password')) {
                <span class="field-error">Ingresa tu contrasenia</span>
              }
            </div>

            @if (errorMessage()) {
              <p
                class="flex items-start gap-2 rounded-xl border border-blush-300 bg-blush-100 px-3.5
                  py-3 text-sm text-blush-700"
                role="alert"
              >
                <app-icon name="alert-circle" [size]="18" />
                {{ errorMessage() }}
              </p>
            }

            <button
              type="submit"
              class="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-800 px-4 py-3
                text-sm font-semibold text-white transition hover:bg-navy-900
                disabled:cursor-not-allowed disabled:opacity-60"
              [disabled]="loading()"
            >
              @if (loading()) {
                <app-spinner [size]="18" />
                Ingresando
              } @else {
                Ingresar
              }
            </button>
          </form>

          <p class="mt-8 text-center text-xs text-navy-300">
            Si olvidaste tu contrasenia, comunicate con secretaria o direccion.
          </p>
        </div>
      </section>
    </div>
  `,
})
export class LoginPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly access = inject(AccessService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly loading = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly errorMessage = signal('');

  protected readonly form = this.formBuilder.nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  protected invalid(control: 'username' | 'password'): boolean {
    const field = this.form.controls[control];
    return field.invalid && (field.dirty || field.touched);
  }

  protected submit(): void {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.authService.login(this.form.getRawValue()).subscribe({
      next: (response) => {
        this.loading.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        if (response.user.mustChangePassword) {
          void this.router.navigate(['/cambiar-password']);
          return;
        }
        void this.router.navigateByUrl(returnUrl ?? this.access.landingPath());
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(errorMessageOf(error, 'No se pudo iniciar sesion'));
      },
    });
  }
}
