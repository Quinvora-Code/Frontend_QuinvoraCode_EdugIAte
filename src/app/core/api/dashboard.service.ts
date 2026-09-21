import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminDashboardResponse,
  StudentDashboardResponse,
  TeacherDashboardResponse,
} from '../models/dashboard.models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/dashboard`;

  student(): Observable<StudentDashboardResponse> {
    return this.http.get<StudentDashboardResponse>(`${this.baseUrl}/student`);
  }

  teacher(): Observable<TeacherDashboardResponse> {
    return this.http.get<TeacherDashboardResponse>(`${this.baseUrl}/teacher`);
  }

  admin(): Observable<AdminDashboardResponse> {
    return this.http.get<AdminDashboardResponse>(`${this.baseUrl}/admin`);
  }
}
