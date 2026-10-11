import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MessageResponse, PageResponse } from '../models/api.models';
import { NotificationResponse } from '../models/announcement.models';
import { toHttpParams } from './query-params';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/notifications`;

  private readonly unread = signal(0);
  private readonly latest = signal<NotificationResponse[]>([]);

  readonly unreadCount = this.unread.asReadonly();
  readonly latestNotifications = this.latest.asReadonly();

  list(page: number, size = 20): Observable<PageResponse<NotificationResponse>> {
    return this.http.get<PageResponse<NotificationResponse>>(this.baseUrl, {
      params: toHttpParams({ page, size }),
    });
  }

  /** Contador y ultimas notificaciones en una sola peticion (al abrir el portal). */
  loadSummary(): Observable<{ unreadCount: number; latest: NotificationResponse[] }> {
    return this.http
      .get<{ unreadCount: number; latest: NotificationResponse[] }>(`${this.baseUrl}/summary`)
      .pipe(
        tap((summary) => {
          this.unread.set(summary.unreadCount);
          this.latest.set(summary.latest);
        }),
      );
  }

  loadLatest(): Observable<NotificationResponse[]> {
    return this.http
      .get<NotificationResponse[]>(`${this.baseUrl}/latest`)
      .pipe(tap((items) => this.latest.set(items)));
  }

  loadUnreadCount(): Observable<{ count: number }> {
    return this.http
      .get<{ count: number }>(`${this.baseUrl}/unread-count`)
      .pipe(tap((result) => this.unread.set(result.count)));
  }

  markAsRead(notificationId: number): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(`${this.baseUrl}/${notificationId}/read`, {}).pipe(
      tap(() => {
        this.unread.update((value) => Math.max(0, value - 1));
        this.latest.update((items) =>
          items.map((item) => (item.id === notificationId ? { ...item, read: true } : item)),
        );
      }),
    );
  }

  markAllAsRead(): Observable<MessageResponse> {
    return this.http.patch<MessageResponse>(`${this.baseUrl}/read-all`, {}).pipe(
      tap(() => {
        this.unread.set(0);
        this.latest.update((items) => items.map((item) => ({ ...item, read: true })));
      }),
    );
  }

  reset(): void {
    this.unread.set(0);
    this.latest.set([]);
  }
}
