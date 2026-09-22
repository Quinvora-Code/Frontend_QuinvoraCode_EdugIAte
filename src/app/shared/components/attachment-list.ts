import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AttachmentResponse } from '../../core/models/assignment.models';
import { Icon } from '../ui/icon';

@Component({
  selector: 'app-attachment-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    @if (attachments().length) {
      <ul class="space-y-2">
        @for (item of attachments(); track item.id) {
          <li
            class="group flex items-center gap-3 rounded-xl border border-navy-100 px-3.5 py-2.5
              text-sm transition duration-300 hover:border-navy-200 hover:bg-navy-50/50"
            animate.enter="enter-fade"
            animate.leave="leave-collapse"
          >
            <span
              class="rounded-lg bg-navy-50 p-1.5 text-navy-500 transition-transform duration-300
                group-hover:-rotate-6 group-hover:scale-110"
            >
              <app-icon [name]="item.type === 'LINK' ? 'link' : 'paperclip'" [size]="16" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium text-navy-800">
                {{ item.label || item.file?.originalName || item.url }}
              </p>
              @if (item.file) {
                <p class="text-xs text-navy-400">{{ sizeOf(item) }}</p>
              } @else if (item.url) {
                <p class="truncate text-xs text-navy-400">{{ item.url }}</p>
              }
            </div>
            @if (item.type === 'LINK') {
              <a
                [href]="item.url"
                target="_blank"
                rel="noopener"
                class="btn-icon"
                aria-label="Abrir enlace"
              >
                <app-icon name="arrow-right" [size]="16" />
              </a>
            } @else {
              <button
                type="button"
                class="btn-icon"
                (click)="download(item)"
                aria-label="Descargar archivo"
              >
                <app-icon name="download" [size]="16" />
              </button>
            }
            @if (removable()) {
              <button
                type="button"
                class="btn-icon btn-icon-danger"
                (click)="removed.emit(item)"
                aria-label="Eliminar adjunto"
              >
                <app-icon name="trash" [size]="16" />
              </button>
            }
          </li>
        }
      </ul>
    } @else {
      <p class="rounded-xl border border-dashed border-navy-200 px-4 py-6 text-center text-sm text-navy-300">
        {{ emptyLabel() }}
      </p>
    }
  `,
})
export class AttachmentList {
  readonly attachments = input.required<AttachmentResponse[]>();
  readonly removable = input(false);
  readonly emptyLabel = input('Sin adjuntos');

  readonly removed = output<AttachmentResponse>();

  private readonly http = inject(HttpClient);

  protected sizeOf(item: AttachmentResponse): string {
    const bytes = item.file?.sizeBytes ?? 0;
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  protected download(item: AttachmentResponse): void {
    if (!item.file) {
      return;
    }
    this.http
      .get(`${environment.apiUrl}${item.file.downloadUrl}`, { responseType: 'blob' })
      .subscribe((blob) => {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = item.file?.originalName ?? 'archivo';
        anchor.click();
        URL.revokeObjectURL(url);
      });
  }
}
