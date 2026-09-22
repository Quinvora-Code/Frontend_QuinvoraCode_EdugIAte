import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ReportSectionOption,
  SectionReportResponse,
  StudentPerformanceResponse,
} from '../models/dashboard.models';

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/reports`;

  sections(): Observable<ReportSectionOption[]> {
    return this.http.get<ReportSectionOption[]>(`${this.baseUrl}/sections`);
  }

  sectionReport(sectionId: number): Observable<SectionReportResponse> {
    return this.http.get<SectionReportResponse>(`${this.baseUrl}/sections/${sectionId}`);
  }

  atRisk(): Observable<StudentPerformanceResponse[]> {
    return this.http.get<StudentPerformanceResponse[]>(`${this.baseUrl}/at-risk`);
  }
}
