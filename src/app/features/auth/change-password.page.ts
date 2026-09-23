import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AccessService } from '../../core/auth/access.service';
import { AuthService } from '../../core/auth/auth.service';
import { SessionStore } from '../../core/auth/session.store';
import { AlertsService } from '../../core/ui/alerts.service';
import { Icon } from '../../shared/ui/icon';

const matchPasswords = (group: AbstractControl) => {
  const password = group.get('newPassword')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password && confirm && password !== confirm ? { mismatch: true } : null;
};

@Component({
  selector: 'app-change-password-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, Icon],
  template: `
    <div class="flex min-h-dvh items-center justify-center bg-canvas px-5 py-12">
      <div class="card card-pad modal-panel w-full max-w-md">
        <span class="inline-flex rounded-xl bg-pine-50 p-2.5 text-pine-600">
          <app-icon name="lock" [size]="22" />
        </span>
        <h1 class="mt-4 text-xl font-semibold text-pine-900">Cambiar contrasenia</h1>
        <p class="mt-1.5 text-sm text-pine-400">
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

          <div class="flex gap-2 pt-2">
            @if (!mustChange()) {
              <button type="button" class="btn btn-secondary flex-1 py-2.5" (click)="cancel()">
                Cancelar
              </button>
            }
            <button
              type="submit"
              class="btn btn-primary flex-1 py-2.5"
              [class.is-busy]="loading()"
              [disabled]="loading()"
            >
              <span>Guardar</span>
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
  private readonly alerts = inject(AlertsService);

  protected readonly loading = signal(false);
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

    void this.alerts
      .run({
        title: 'Cambiar contrasenia',
        text: 'Se cerraran tus sesiones abiertas y deberas ingresar con la nueva clave.',
        confirmText: 'Si, cambiar',
        action: () => this.authService.changePassword(this.form.getRawValue()),
        successTitle: 'Contrasenia actualizada',
        successText: 'Vuelve a iniciar sesion con tu nueva clave.',
        busy: this.loading,
      })
      .then((result) => {
        if (result) {
          this.authService.endSession();
        }
      });
  }

  protected cancel(): void {
    void this.router.navigateByUrl(this.access.landingPath());
  }
}
