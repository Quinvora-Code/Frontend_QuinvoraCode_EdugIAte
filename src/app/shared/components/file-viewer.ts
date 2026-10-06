import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { firstValueFrom } from 'rxjs';
import { FilesService, previewKindOf } from '../../core/api/files.service';
import { FileResponse } from '../../core/models/assignment.models';
import { Icon } from '../ui/icon';
import { Modal } from '../ui/modal';
import { Spinner } from '../ui/spinner';

const ZOOM_LEVELS = [0.75, 1, 1.25, 1.5, 2];
const MAX_PIXEL_RATIO = 2;

@Component({
  selector: 'app-file-viewer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Modal, Icon, Spinner],
  template: `
    <app-modal
      [title]="file().originalName"
      [subtitle]="subtitle()"
      widthClass="sm:max-w-4xl"
      (closed)="closed.emit()"
    >
      @if (kind() === 'pdf' && !error()) {
        <div
          class="sticky -top-4 z-10 -mx-5 -mt-4 mb-4 flex items-center justify-between gap-3
            border-b border-pine-100 bg-surface/95 px-5 py-2 backdrop-blur"
        >
          <p class="text-xs font-medium text-pine-400">
            {{ pageCount() ? pageCount() + (pageCount() === 1 ? ' pagina' : ' paginas') : 'Abriendo documento' }}
          </p>
          <div class="flex items-center gap-1">
            <button
              type="button"
              class="btn-icon"
              [disabled]="zoomIndex() === 0 || loading()"
              (click)="changeZoom(-1)"
              aria-label="Reducir"
            >
              <app-icon name="minus" [size]="16" />
            </button>
            <span class="w-12 text-center text-xs font-semibold text-pine-600">
              {{ zoomPercent() }}%
            </span>
            <button
              type="button"
              class="btn-icon"
              [disabled]="zoomIndex() === zoomLevels.length - 1 || loading()"
              (click)="changeZoom(1)"
              aria-label="Ampliar"
            >
              <app-icon name="plus" [size]="16" />
            </button>
          </div>
        </div>
      }

      @if (loading()) {
        <div class="flex justify-center py-16"><app-spinner label="Cargando vista previa" /></div>
      }

      @if (error(); as message) {
        <div class="flex flex-col items-center gap-3 py-14 text-center">
          <span class="rounded-2xl bg-blush-100 p-3 text-blush-600">
            <app-icon name="alert-circle" [size]="24" />
          </span>
          <p class="text-sm font-medium text-pine-700">{{ message }}</p>
        </div>
      } @else if (kind() === 'pdf') {
        <div #pages class="min-h-[50vh] space-y-4 overflow-x-auto rounded-xl bg-pine-50/70 p-3 sm:p-4"></div>
      } @else if (kind() === 'image') {
        @if (imageUrl(); as src) {
          <img [src]="src" [alt]="file().originalName" class="mx-auto max-h-[70vh] rounded-lg object-contain" />
        }
      } @else {
        <div class="flex flex-col items-center gap-3 py-14 text-center">
          <span class="rounded-2xl bg-pine-50 p-3 text-pine-500">
            <app-icon name="file-text" [size]="24" />
          </span>
          <p class="text-sm font-medium text-pine-700">
            Los archivos .{{ file().extension }} no tienen vista previa
          </p>
          <p class="text-xs text-pine-400">Descargalo para abrirlo en tu equipo.</p>
        </div>
      }

      <div modalFooter class="flex gap-2">
        <button type="button" class="btn btn-secondary" (click)="closed.emit()">Cerrar</button>
        <button
          type="button"
          class="btn btn-primary"
          [disabled]="downloading()"
          [class.is-busy]="downloading()"
          (click)="download()"
        >
          <app-icon name="download" [size]="16" />
          Descargar
        </button>
      </div>
    </app-modal>
  `,
})
export class FileViewer {
  readonly file = input.required<FileResponse>();
  readonly closed = output<void>();

  private readonly files = inject(FilesService);
  private readonly pagesHost = viewChild<ElementRef<HTMLDivElement>>('pages');

  protected readonly zoomLevels = ZOOM_LEVELS;
  protected readonly kind = computed(() => previewKindOf(this.file()));
  protected readonly loading = signal(false);
  protected readonly downloading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly imageUrl = signal<string | null>(null);
  protected readonly pageCount = signal(0);
  protected readonly zoomIndex = signal(ZOOM_LEVELS.indexOf(1));
  protected readonly zoomPercent = computed(() => Math.round(ZOOM_LEVELS[this.zoomIndex()] * 100));
  protected readonly subtitle = computed(() => sizeLabel(this.file().sizeBytes));

  private blob: Blob | null = null;
  private document: PDFDocumentProxy | null = null;
  private renderToken = 0;

  constructor() {
    afterNextRender(() => void this.open());
    inject(DestroyRef).onDestroy(() => this.release());
  }

  protected changeZoom(step: number): void {
    const next = Math.min(Math.max(this.zoomIndex() + step, 0), ZOOM_LEVELS.length - 1);
    if (next === this.zoomIndex()) {
      return;
    }
    this.zoomIndex.set(next);
    void this.renderPages();
  }

  protected async download(): Promise<void> {
    if (this.blob) {
      this.files.save(this.blob, this.file().originalName);
      return;
    }
    this.downloading.set(true);
    try {
      this.blob = await firstValueFrom(this.files.blob(this.file()));
      this.files.save(this.blob, this.file().originalName);
    } catch {
      this.error.set('No se pudo descargar el archivo');
    } finally {
      this.downloading.set(false);
    }
  }

  private async open(): Promise<void> {
    if (this.kind() === 'none') {
      return;
    }
    this.loading.set(true);
    try {
      this.blob = await firstValueFrom(this.files.blob(this.file()));
      if (this.kind() === 'image') {
        this.imageUrl.set(URL.createObjectURL(this.blob));
        this.loading.set(false);
        return;
      }
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs/pdf.worker.min.mjs', document.baseURI).href;
      this.document = await pdfjs.getDocument({ data: new Uint8Array(await this.blob.arrayBuffer()) }).promise;
      this.pageCount.set(this.document.numPages);
      await this.renderPages();
    } catch {
      this.loading.set(false);
      this.error.set('No se pudo abrir el archivo. Puede que ya no este disponible.');
    }
  }

  private async renderPages(): Promise<void> {
    const host = this.pagesHost()?.nativeElement;
    const pdf = this.document;
    if (!host || !pdf) {
      return;
    }
    const token = ++this.renderToken;
    this.loading.set(true);
    host.replaceChildren();
    const padding = parseFloat(getComputedStyle(host).paddingLeft) * 2;
    const availableWidth = (host.clientWidth || 720) - padding;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const zoom = ZOOM_LEVELS[this.zoomIndex()];

    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      if (token !== this.renderToken) {
        return;
      }
      const base = page.getViewport({ scale: 1 });
      const scale = (availableWidth / base.width) * zoom;
      const viewport = page.getViewport({ scale: scale * pixelRatio });

      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${zoom * 100}%`;
      canvas.className = 'mx-auto block max-w-none rounded-lg bg-white shadow-sm ring-1 ring-pine-100';
      canvas.setAttribute('aria-label', `Pagina ${number} de ${pdf.numPages}`);
      host.appendChild(canvas);

      await page.render({ canvas, viewport }).promise;
      if (number === 1) {
        this.loading.set(false);
      }
    }
    this.loading.set(false);
  }

  private release(): void {
    this.renderToken++;
    const url = this.imageUrl();
    if (url) {
      URL.revokeObjectURL(url);
    }
    void this.document?.loadingTask.destroy();
    this.document = null;
    this.blob = null;
  }
}

function sizeLabel(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
