import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/api.models';
import {
  AttendanceSessionResponse,
  AttendanceSettingsRequest,
  AttendanceSettingsResponse,
  OpenAttendanceSessionRequest,
  SaveAttendanceRequest,
  StudentAttendanceResponse,
  TeacherClassResponse,
} from '../models/attendance.models';
import { toHttpParams } from './query-params';

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/attendance`;
  private readonly settingsUrl = `${environment.apiUrl}/attendance-settings`;

  myClasses(date?: string): Observable<TeacherClassResponse[]> {
    return this.http.get<TeacherClassResponse[]>(`${this.baseUrl}/my-classes`, {
      params: toHttpParams({ date }),
    });
  }

  openSession(request: OpenAttendanceSessionRequest): Observable<AttendanceSessionResponse> {
    return this.http.post<AttendanceSessionResponse>(`${this.baseUrl}/sessions`, request);
  }

  session(sessionId: number): Observable<AttendanceSessionResponse> {
    return this.http.get<AttendanceSessionResponse>(`${this.baseUrl}/sessions/${sessionId}`);
  }

  save(sessionId: number, request: SaveAttendanceRequest): Observable<AttendanceSessionResponse> {
    return this.http.put<AttendanceSessionResponse>(
      `${this.baseUrl}/sessions/${sessionId}`,
      request,
    );
  }

  history(
    courseAssignmentId: number,
    page: number,
    size: number,
    from?: string,
    to?: string,
  ): Observable<PageResponse<AttendanceSessionResponse>> {
    return this.http.get<PageResponse<AttendanceSessionResponse>>(`${this.baseUrl}/sessions`, {
      params: toHttpParams({ courseAssignmentId, page, size, from, to }),
    });
  }

  myAttendance(
    courseAssignmentId?: number,
    from?: string,
    to?: string,
  ): Observable<StudentAttendanceResponse> {
    return this.http.get<StudentAttendanceResponse>(`${this.baseUrl}/me`, {
      params: toHttpParams({ courseAssignmentId, from, to }),
    });
  }

  studentAttendance(
    studentId: number,
    courseAssignmentId?: number,
    from?: string,
    to?: string,
  ): Observable<StudentAttendanceResponse> {
    return this.http.get<StudentAttendanceResponse>(`${this.baseUrl}/students/${studentId}`, {
      params: toHttpParams({ courseAssignmentId, from, to }),
    });
  }

  activeSettings(): Observable<AttendanceSettingsResponse> {
    return this.http.get<AttendanceSettingsResponse>(`${this.settingsUrl}/active`);
  }

  settings(academicYearId: number): Observable<AttendanceSettingsResponse> {
    return this.http.get<AttendanceSettingsResponse>(`${this.settingsUrl}/${academicYearId}`);
  }

  updateSettings(
    academicYearId: number,
    request: AttendanceSettingsRequest,
  ): Observable<AttendanceSettingsResponse> {
    return this.http.put<AttendanceSettingsResponse>(
      `${this.settingsUrl}/${academicYearId}`,
      request,
    );
  }
}
