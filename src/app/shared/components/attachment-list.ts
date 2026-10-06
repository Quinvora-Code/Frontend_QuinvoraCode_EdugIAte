import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FilesService, previewKindOf } from '../../core/api/files.service';
import { AttachmentResponse, FileResponse } from '../../core/models/assignment.models';
import { Icon } from '../ui/icon';
import { FileViewer } from './file-viewer';

@Component({
  selector: 'app-attachment-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, FileViewer],
  template: `
    @if (attachments().length) {
      <ul class="space-y-2">
        @for (item of attachments(); track item.id) {
          <li
            class="group flex items-center gap-3 rounded-xl border border-pine-100 px-3.5 py-2.5
              text-sm transition duration-300 hover:border-pine-200 hover:bg-pine-50/50"
            animate.enter="enter-fade"
            animate.leave="leave-collapse"
          >
            <span
              class="rounded-lg bg-pine-50 p-1.5 text-pine-500 transition-transform duration-300
                group-hover:-rotate-6 group-hover:scale-110"
            >
              <app-icon [name]="item.type === 'LINK' ? 'link' : 'paperclip'" [size]="16" />
            </span>
            <div class="min-w-0 flex-1">
              @if (item.file && canPreview(item.file)) {
                <button
                  type="button"
                  class="block max-w-full truncate text-left font-medium text-pine-800 hover:underline"
                  (click)="preview(item)"
                >
                  {{ item.label || item.file.originalName }}
                </button>
              } @else {
                <p class="truncate font-medium text-pine-800">
                  {{ item.label || item.file?.originalName || item.url }}
                </p>
              }
              @if (item.file) {
                <p class="text-xs text-pine-400">
                  {{ item.file.extension.toUpperCase() }} · {{ sizeOf(item) }}
                </p>
              } @else if (item.url) {
                <p class="truncate text-xs text-pine-400">{{ item.url }}</p>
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
              @if (item.file && canPreview(item.file)) {
                <button
                  type="button"
                  class="btn-icon"
                  (click)="preview(item)"
                  title="Vista previa"
                  aria-label="Ver archivo"
                >
                  <app-icon name="eye" [size]="16" />
                </button>
              }
              <button
                type="button"
                class="btn-icon"
                (click)="download(item)"
                title="Descargar"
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
      <p class="rounded-xl border border-dashed border-pine-200 px-4 py-6 text-center text-sm text-pine-300">
        {{ emptyLabel() }}
      </p>
    }

    @if (previewing(); as file) {
      <app-file-viewer [file]="file" (closed)="previewing.set(null)" />
    }
  `,
})
export class AttachmentList {
  readonly attachments = input.required<AttachmentResponse[]>();
  readonly removable = input(false);
  readonly emptyLabel = input('Sin adjuntos');

  readonly removed = output<AttachmentResponse>();

  private readonly files = inject(FilesService);

  protected readonly previewing = signal<FileResponse | null>(null);

  protected canPreview(file: FileResponse): boolean {
    return previewKindOf(file) !== 'none';
  }

  protected preview(item: AttachmentResponse): void {
    this.previewing.set(item.file ?? null);
  }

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
    if (item.file) {
      this.files.download(item.file);
    }
  }
}
