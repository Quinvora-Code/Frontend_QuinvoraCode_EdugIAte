import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MessageResponse } from '../models/api.models';
import {
  ScheduleSlotRequest,
  ScheduleSlotResponse,
  WeeklyScheduleResponse,
} from '../models/academic.models';
import { ResponseCache } from '../http/response-cache';
import { toHttpParams } from './query-params';

const FIVE_MINUTES = 5 * 60_000;

@Injectable({ providedIn: 'root' })
export class ScheduleService {
  private readonly http = inject(HttpClient);
  private readonly cache = inject(ResponseCache);
  private readonly baseUrl = `${environment.apiUrl}/schedules`;

  bySection(sectionId: number): Observable<WeeklyScheduleResponse> {
    return this.http.get<WeeklyScheduleResponse>(`${this.baseUrl}/sections/${sectionId}`);
  }

  byTeacher(teacherId: number, academicYearId?: number): Observable<WeeklyScheduleResponse> {
    return this.http.get<WeeklyScheduleResponse>(`${this.baseUrl}/teachers/${teacherId}`, {
      params: toHttpParams({ academicYearId }),
    });
  }

  myTeacherSchedule(): Observable<WeeklyScheduleResponse> {
    return this.cache.get('schedules/me/teacher', FIVE_MINUTES, () =>
      this.http.get<WeeklyScheduleResponse>(`${this.baseUrl}/me/teacher`),
    );
  }

  myStudentSchedule(): Observable<WeeklyScheduleResponse> {
    return this.cache.get('schedules/me/student', FIVE_MINUTES, () =>
      this.http.get<WeeklyScheduleResponse>(`${this.baseUrl}/me/student`),
    );
  }

  createSlot(request: ScheduleSlotRequest): Observable<ScheduleSlotResponse> {
    return this.http.post<ScheduleSlotResponse>(`${this.baseUrl}/slots`, request);
  }

  updateSlot(slotId: number, request: ScheduleSlotRequest): Observable<ScheduleSlotResponse> {
    return this.http.put<ScheduleSlotResponse>(`${this.baseUrl}/slots/${slotId}`, request);
  }

  deleteSlot(slotId: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.baseUrl}/slots/${slotId}`);
  }
}
