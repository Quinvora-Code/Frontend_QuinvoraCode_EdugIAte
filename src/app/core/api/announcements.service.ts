import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MessageResponse, PageResponse } from '../models/api.models';
import {
  AnnouncementAudience,
  AnnouncementRequest,
  AnnouncementResponse,
  AnnouncementStatus,
} from '../models/announcement.models';
import { toHttpParams } from './query-params';

@Injectable({ providedIn: 'root' })
export class AnnouncementsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/announcements`;

  feed(page = 0, size = 20): Observable<PageResponse<AnnouncementResponse>> {
    return this.http.get<PageResponse<AnnouncementResponse>>(`${this.baseUrl}/feed`, {
      params: toHttpParams({ page, size }),
    });
  }

  manage(
    page: number,
    size: number,
    status?: AnnouncementStatus,
    audience?: AnnouncementAudience,
  ): Observable<PageResponse<AnnouncementResponse>> {
    return this.http.get<PageResponse<AnnouncementResponse>>(this.baseUrl, {
      params: toHttpParams({ page, size, status, audience }),
    });
  }

  mine(page: number, size: number, status?: AnnouncementStatus) {
    return this.http.get<PageResponse<AnnouncementResponse>>(`${this.baseUrl}/mine`, {
      params: toHttpParams({ page, size, status }),
    });
  }

  get(announcementId: number): Observable<AnnouncementResponse> {
    return this.http.get<AnnouncementResponse>(`${this.baseUrl}/${announcementId}`);
  }

  create(request: AnnouncementRequest): Observable<AnnouncementResponse> {
    return this.http.post<AnnouncementResponse>(this.baseUrl, request);
  }

  update(announcementId: number, request: AnnouncementRequest): Observable<AnnouncementResponse> {
    return this.http.put<AnnouncementResponse>(`${this.baseUrl}/${announcementId}`, request);
  }

  publish(announcementId: number): Observable<AnnouncementResponse> {
    return this.http.patch<AnnouncementResponse>(`${this.baseUrl}/${announcementId}/publish`, {});
  }

  archive(announcementId: number): Observable<AnnouncementResponse> {
    return this.http.patch<AnnouncementResponse>(`${this.baseUrl}/${announcementId}/archive`, {});
  }

  uploadImage(announcementId: number, image: File): Observable<AnnouncementResponse> {
    const body = new FormData();
    body.append('image', image);
    return this.http.post<AnnouncementResponse>(`${this.baseUrl}/${announcementId}/image`, body);
  }

  removeImage(announcementId: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.baseUrl}/${announcementId}/image`);
  }

  markAsRead(announcementId: number): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(`${this.baseUrl}/${announcementId}/read`, {});
  }

  remove(announcementId: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.baseUrl}/${announcementId}`);
  }
}
