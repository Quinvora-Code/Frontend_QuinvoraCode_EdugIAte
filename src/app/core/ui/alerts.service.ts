import { Injectable, PLATFORM_ID, WritableSignal, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, firstValueFrom } from 'rxjs';
import type { SweetAlertIcon, SweetAlertOptions } from 'sweetalert2';
import { errorMessageOf } from '../http/error.interceptor';

type SwalModule = typeof import('sweetalert2').default;

export type AlertTone = 'primary' | 'danger' | 'success' | 'warning';

export interface ConfirmOptions {
  title: string;
  text?: string;
  confirmText?: string;
  cancelText?: string;
  tone?: AlertTone;
  icon?: SweetAlertIcon;
}

export interface ActionOptions<T> extends ConfirmOptions {
  action: () => Observable<T>;
  successTitle?: string | ((result: T) => string);
  successText?: string | ((result: T) => string | undefined);
  persistentSuccess?: boolean;
  busy?: WritableSignal<boolean>;
}

export interface TaskOptions<T> {
  loadingTitle: string;
  loadingText?: string;
  action: () => Observable<T>;
  successTitle?: string | ((result: T) => string);
  successText?: string | ((result: T) => string | undefined);
  busy?: WritableSignal<boolean>;
}

const ICON_COLORS: Record<string, string> = {
  success: '#1f7a4d',
  error: '#c43c3c',
  warning: '#c9920f',
  info: '#2f855a',
  question: '#2f855a',
};

const TONE_ICON: Record<AlertTone, SweetAlertIcon> = {
  primary: 'question',
  danger: 'warning',
  success: 'question',
  warning: 'warning',
};

const TONE_BUTTON: Record<AlertTone, string> = {
  primary: 'btn btn-primary',
  danger: 'btn btn-danger',
  success: 'btn btn-success',
  warning: 'btn btn-primary',
};

@Injectable({ providedIn: 'root' })
export class AlertsService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private swal: Promise<SwalModule> | null = null;

  preload(): void {
    if (this.browser) {
      void this.load();
    }
  }

  async confirm(options: ConfirmOptions): Promise<boolean> {
    if (!this.browser) {
      return false;
    }
    const swal = await this.load();
    const result = await swal.fire({
      ...this.base(options.icon ?? TONE_ICON[options.tone ?? 'primary']),
      title: options.title,
      text: options.text,
      showCancelButton: true,
      reverseButtons: true,
      focusCancel: options.tone === 'danger',
      confirmButtonText: options.confirmText ?? 'Confirmar',
      cancelButtonText: options.cancelText ?? 'Cancelar',
      customClass: this.classes(options.tone ?? 'primary'),
    });
    return result.isConfirmed;
  }

  async run<T>(options: ActionOptions<T>): Promise<T | null> {
    if (!this.browser || options.busy?.()) {
      return null;
    }
    options.busy?.set(true);
    try {
      const swal = await this.load();
      let completed = false;
      let value: T | undefined;

      const outcome = await swal.fire({
        ...this.base(options.icon ?? TONE_ICON[options.tone ?? 'primary']),
        title: options.title,
        text: options.text,
        showCancelButton: true,
        reverseButtons: true,
        focusCancel: options.tone === 'danger',
        confirmButtonText: options.confirmText ?? 'Confirmar',
        cancelButtonText: options.cancelText ?? 'Cancelar',
        customClass: this.classes(options.tone ?? 'primary'),
        showLoaderOnConfirm: true,
        allowOutsideClick: () => !swal.isLoading(),
        allowEscapeKey: () => !swal.isLoading(),
        preConfirm: async () => {
          try {
            value = await firstValueFrom(options.action());
            completed = true;
            return true;
          } catch (error) {
            swal.showValidationMessage(errorMessageOf(error, 'No se pudo completar la accion'));
            return false;
          }
        },
      });

      if (!outcome.isConfirmed || !completed) {
        return null;
      }
      const result = value as T;
      void this.celebrate(options, result);
      return result;
    } finally {
      options.busy?.set(false);
    }
  }

  async task<T>(options: TaskOptions<T>): Promise<T | null> {
    if (!this.browser || options.busy?.()) {
      return null;
    }
    options.busy?.set(true);
    const swal = await this.load();
    void swal.fire({
      ...this.base(undefined),
      title: options.loadingTitle,
      text: options.loadingText,
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => swal.showLoading(),
    });

    try {
      const result = await firstValueFrom(options.action());
      void this.celebrate(options, result);
      return result;
    } catch (error) {
      void this.error('No se pudo completar', errorMessageOf(error));
      return null;
    } finally {
      options.busy?.set(false);
    }
  }

  async success(title: string, text?: string, persistent = false): Promise<void> {
    if (!this.browser) {
      return;
    }
    const swal = await this.load();
    await swal.fire({
      ...this.base('success'),
      title,
      text,
      showConfirmButton: persistent,
      confirmButtonText: 'Entendido',
      timer: persistent ? undefined : 1700,
      timerProgressBar: !persistent,
      customClass: this.classes('primary'),
    });
  }

  async error(title: string, text?: string): Promise<void> {
    if (!this.browser) {
      return;
    }
    const swal = await this.load();
    await swal.fire({
      ...this.base('error'),
      title,
      text,
      confirmButtonText: 'Entendido',
      customClass: this.classes('primary'),
    });
  }

  async warning(title: string, text?: string): Promise<void> {
    if (!this.browser) {
      return;
    }
    const swal = await this.load();
    await swal.fire({
      ...this.base('warning'),
      title,
      text,
      confirmButtonText: 'Entendido',
      customClass: this.classes('primary'),
    });
  }

  private async celebrate<T>(
    options: Pick<ActionOptions<T>, 'successTitle' | 'successText' | 'persistentSuccess'>,
    result: T,
  ): Promise<void> {
    if (!options.successTitle) {
      const swal = await this.load();
      swal.close();
      return;
    }
    const title =
      typeof options.successTitle === 'function' ? options.successTitle(result) : options.successTitle;
    const text =
      typeof options.successText === 'function' ? options.successText(result) : options.successText;
    await this.success(title, text, options.persistentSuccess ?? false);
  }

  private base(icon: SweetAlertIcon | undefined): SweetAlertOptions {
    return {
      icon,
      iconColor: icon ? ICON_COLORS[icon] : undefined,
      buttonsStyling: false,
      heightAuto: false,
      returnFocus: true,
    };
  }

  private classes(tone: AlertTone): SweetAlertOptions['customClass'] {
    return {
      popup: 'swal-card',
      title: 'swal-heading',
      htmlContainer: 'swal-body',
      actions: 'swal-actions',
      confirmButton: TONE_BUTTON[tone],
      cancelButton: 'btn btn-secondary',
      validationMessage: 'swal-validation',
    };
  }

  private load(): Promise<SwalModule> {
    this.swal ??= import('sweetalert2').then((module) => module.default);
    return this.swal;
  }
}
