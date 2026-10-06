import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FileResponse } from '../models/assignment.models';

export type FilePreviewKind = 'pdf' | 'image' | 'none';

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

export function previewKindOf(file: FileResponse): FilePreviewKind {
  const extension = file.extension?.toLowerCase() ?? '';
  if (extension === 'pdf' || file.contentType === 'application/pdf') {
    return 'pdf';
  }
  if (IMAGE_EXTENSIONS.includes(extension) || file.contentType?.startsWith('image/')) {
    return 'image';
  }
  return 'none';
}

@Injectable({ providedIn: 'root' })
export class FilesService {
  private readonly http = inject(HttpClient);

  blob(file: FileResponse): Observable<Blob> {
    return this.http.get(`${environment.apiUrl}${file.downloadUrl}`, { responseType: 'blob' });
  }

  save(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  download(file: FileResponse): void {
    this.blob(file).subscribe((blob) => this.save(blob, file.originalName));
  }
}
