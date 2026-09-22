import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  detail?: string;
  duration: number;
}

const DEFAULT_DURATION = 5000;

@Injectable({ providedIn: 'root' })
export class ToastService {
  private sequence = 0;
  private readonly items = signal<Toast[]>([]);

  readonly toasts = this.items.asReadonly();

  success(title: string, detail?: string): void {
    this.push('success', title, detail);
  }

  error(title: string, detail?: string): void {
    this.push('error', title, detail, 8000);
  }

  info(title: string, detail?: string): void {
    this.push('info', title, detail);
  }

  warning(title: string, detail?: string): void {
    this.push('warning', title, detail);
  }

  dismiss(id: number): void {
    this.items.update((list) => list.filter((toast) => toast.id !== id));
  }

  private push(kind: ToastKind, title: string, detail?: string, duration = DEFAULT_DURATION): void {
    const id = ++this.sequence;
    this.items.update((list) => [...list, { id, kind, title, detail, duration }]);
    setTimeout(() => this.dismiss(id), duration);
  }
}
