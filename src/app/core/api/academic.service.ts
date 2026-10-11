import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MessageResponse, PageResponse } from '../models/api.models';
import {
  AcademicPeriodRequest,
  AcademicPeriodResponse,
  AcademicYearRequest,
  AcademicYearResponse,
  CourseAssignmentRequest,
  CourseAssignmentResponse,
  CourseRequest,
  CourseResponse,
  GradeResponse,
  SectionRequest,
  SectionResponse,
} from '../models/academic.models';
import { ResponseCache } from '../http/response-cache';
import { toHttpParams } from './query-params';

const FIVE_MINUTES = 5 * 60_000;
const THIRTY_MINUTES = 30 * 60_000;

@Injectable({ providedIn: 'root' })
export class AcademicService {
  private readonly http = inject(HttpClient);
  private readonly cache = inject(ResponseCache);
  private readonly api = environment.apiUrl;

  academicYears(): Observable<AcademicYearResponse[]> {
    return this.http.get<AcademicYearResponse[]>(`${this.api}/academic-years`);
  }

  activeYear(): Observable<AcademicYearResponse> {
    return this.http.get<AcademicYearResponse>(`${this.api}/academic-years/active`);
  }

  createYear(request: AcademicYearRequest): Observable<AcademicYearResponse> {
    return this.http.post<AcademicYearResponse>(`${this.api}/academic-years`, request);
  }

  updateYear(yearId: number, request: AcademicYearRequest): Observable<AcademicYearResponse> {
    return this.http.put<AcademicYearResponse>(`${this.api}/academic-years/${yearId}`, request);
  }

  activateYear(yearId: number): Observable<AcademicYearResponse> {
    return this.http.patch<AcademicYearResponse>(
      `${this.api}/academic-years/${yearId}/activate`,
      {},
    );
  }

  closeYear(yearId: number): Observable<AcademicYearResponse> {
    return this.http.patch<AcademicYearResponse>(`${this.api}/academic-years/${yearId}/close`, {});
  }

  addPeriod(yearId: number, request: AcademicPeriodRequest): Observable<AcademicPeriodResponse> {
    return this.http.post<AcademicPeriodResponse>(
      `${this.api}/academic-years/${yearId}/periods`,
      request,
    );
  }

  updatePeriod(
    periodId: number,
    request: AcademicPeriodRequest,
  ): Observable<AcademicPeriodResponse> {
    return this.http.put<AcademicPeriodResponse>(
      `${this.api}/academic-years/periods/${periodId}`,
      request,
    );
  }

  deletePeriod(periodId: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.api}/academic-years/periods/${periodId}`);
  }

  grades(): Observable<GradeResponse[]> {
    return this.cache.get('grades', THIRTY_MINUTES, () =>
      this.http.get<GradeResponse[]>(`${this.api}/grades`),
    );
  }

  courses(
    page: number,
    size: number,
    search?: string,
    active?: boolean,
  ): Observable<PageResponse<CourseResponse>> {
    return this.http.get<PageResponse<CourseResponse>>(`${this.api}/courses`, {
      params: toHttpParams({ page, size, search, active }),
    });
  }

  activeCourses(): Observable<CourseResponse[]> {
    return this.http.get<CourseResponse[]>(`${this.api}/courses/active`);
  }

  createCourse(request: CourseRequest): Observable<CourseResponse> {
    return this.http.post<CourseResponse>(`${this.api}/courses`, request);
  }

  updateCourse(courseId: number, request: CourseRequest): Observable<CourseResponse> {
    return this.http.put<CourseResponse>(`${this.api}/courses/${courseId}`, request);
  }

  changeCourseStatus(courseId: number, active: boolean): Observable<CourseResponse> {
    return this.http.patch<CourseResponse>(
      `${this.api}/courses/${courseId}/status`,
      {},
      { params: toHttpParams({ active }) },
    );
  }

  sections(academicYearId?: number, onlyActive = true): Observable<SectionResponse[]> {
    return this.http.get<SectionResponse[]>(`${this.api}/sections`, {
      params: toHttpParams({ academicYearId, onlyActive }),
    });
  }

  section(sectionId: number): Observable<SectionResponse> {
    return this.http.get<SectionResponse>(`${this.api}/sections/${sectionId}`);
  }

  createSection(request: SectionRequest): Observable<SectionResponse> {
    return this.http.post<SectionResponse>(`${this.api}/sections`, request);
  }

  updateSection(sectionId: number, request: SectionRequest): Observable<SectionResponse> {
    return this.http.put<SectionResponse>(`${this.api}/sections/${sectionId}`, request);
  }

  changeSectionStatus(sectionId: number, active: boolean): Observable<SectionResponse> {
    return this.http.patch<SectionResponse>(
      `${this.api}/sections/${sectionId}/status`,
      {},
      { params: toHttpParams({ active }) },
    );
  }

  sectionCourseAssignments(sectionId: number): Observable<CourseAssignmentResponse[]> {
    return this.http.get<CourseAssignmentResponse[]>(
      `${this.api}/sections/${sectionId}/course-assignments`,
    );
  }

  teacherCourseAssignments(
    teacherId: number,
    academicYearId?: number,
  ): Observable<CourseAssignmentResponse[]> {
    return this.http.get<CourseAssignmentResponse[]>(`${this.api}/course-assignments`, {
      params: toHttpParams({ teacherId, academicYearId }),
    });
  }

  myCourseAssignments(): Observable<CourseAssignmentResponse[]> {
    return this.cache.get('course-assignments/me', FIVE_MINUTES, () =>
      this.http.get<CourseAssignmentResponse[]>(`${this.api}/course-assignments/me`),
    );
  }

  myStudentCourses(): Observable<CourseAssignmentResponse[]> {
    return this.cache.get('course-assignments/my-section', FIVE_MINUTES, () =>
      this.http.get<CourseAssignmentResponse[]>(`${this.api}/course-assignments/my-section`),
    );
  }

  createCourseAssignment(request: CourseAssignmentRequest): Observable<CourseAssignmentResponse> {
    return this.http.post<CourseAssignmentResponse>(`${this.api}/course-assignments`, request);
  }

  updateCourseAssignment(
    id: number,
    request: CourseAssignmentRequest,
  ): Observable<CourseAssignmentResponse> {
    return this.http.put<CourseAssignmentResponse>(`${this.api}/course-assignments/${id}`, request);
  }

  deleteCourseAssignment(id: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.api}/course-assignments/${id}`);
  }
}
