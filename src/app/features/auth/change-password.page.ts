import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AccessService } from '../../core/auth/access.service';
import { AuthService } from '../../core/auth/auth.service';
import { SessionStore } from '../../core/auth/session.store';
import { errorMessageOf } from '../../core/http/error.interceptor';
import { ToastService } from '../../core/ui/toast.service';
import { Icon } from '../../shared/ui/icon';
import { Spinner } from '../../shared/ui/spinner';

const matchPasswords = (group: AbstractControl) => {
  const password = group.get('newPassword')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password && confirm && password !== confirm ? { mismatch: true } : null;
};

@Component({
  selector: 'app-change-password-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, Icon, Spinner],
  template: `
    <div class="flex min-h-dvh items-center justify-center bg-canvas px-5 py-12">
      <div class="card card-pad w-full max-w-md">
        <span class="inline-flex rounded-xl bg-navy-50 p-2.5 text-navy-600">
          <app-icon name="lock" [size]="22" />
        </span>
        <h1 class="mt-4 text-xl font-semibold text-navy-900">Cambiar contrasenia</h1>
        <p class="mt-1.5 text-sm text-navy-400">
          @if (mustChange()) {
            Por seguridad debes definir una contrasenia propia antes de continuar.
          } @else {
            Define una nueva contrasenia para tu cuenta.
          }
        </p>

        <form class="mt-6 space-y-4" [formGroup]="form" (ngSubmit)="submit()">
          <div>
            <label class="field-label" for="currentPassword">Contrasenia actual</label>
            <input
              id="currentPassword"
              type="password"
              formControlName="currentPassword"
              class="field-control"
              autocomplete="current-password"
            />
          </div>
          <div>
            <label class="field-label" for="newPassword">Nueva contrasenia</label>
            <input
              id="newPassword"
              type="password"
              formControlName="newPassword"
              class="field-control"
              autocomplete="new-password"
            />
            @if (form.controls.newPassword.touched && form.controls.newPassword.invalid) {
              <span class="field-error">Debe tener al menos 8 caracteres</span>
            }
          </div>
          <div>
            <label class="field-label" for="confirmPassword">Confirmar contrasenia</label>
            <input
              id="confirmPassword"
              type="password"
              formControlName="confirmPassword"
              class="field-control"
              autocomplete="new-password"
            />
            @if (form.errors?.['mismatch'] && form.controls.confirmPassword.touched) {
              <span class="field-error">Las contrasenias no coinciden</span>
            }
          </div>

          @if (errorMessage()) {
            <p
              class="rounded-xl border border-blush-300 bg-blush-100 px-3.5 py-3 text-sm
                text-blush-700"
              role="alert"
            >
              {{ errorMessage() }}
            </p>
          }

          <div class="flex gap-2 pt-2">
            @if (!mustChange()) {
              <button
                type="button"
                class="flex-1 rounded-xl border border-navy-200 px-4 py-2.5 text-sm font-semibold
                  text-navy-600 transition hover:bg-navy-50"
                (click)="cancel()"
              >
                Cancelar
              </button>
            }
            <button
              type="submit"
              class="flex flex-1 items-center justify-center gap-2 rounded-xl bg-navy-800 px-4 py-2.5
                text-sm font-semibold text-white transition hover:bg-navy-900
                disabled:cursor-not-allowed disabled:opacity-60"
              [disabled]="loading()"
            >
              @if (loading()) {
                <app-spinner [size]="18" />
              }
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class ChangePasswordPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly session = inject(SessionStore);
  private readonly access = inject(AccessService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly mustChange = this.session.mustChangePassword;

  protected readonly form = this.formBuilder.nonNullable.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: matchPasswords },
  );

  protected submit(): void {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.authService.changePassword(this.form.getRawValue()).subscribe({
      next: () => {
        this.toast.success('Contrasenia actualizada', 'Vuelve a iniciar sesion con la nueva clave');
        this.authService.endSession();
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(errorMessageOf(error, 'No se pudo actualizar la contrasenia'));
      },
    });
  }

  protected cancel(): void {
    void this.router.navigateByUrl(this.access.landingPath());
  }
}
