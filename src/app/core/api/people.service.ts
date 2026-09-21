import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/api.models';
import {
  EnrollmentResponse,
  PromotionPreviewResponse,
  PromotionRequest,
  PromotionResultResponse,
  StudentRequest,
  StudentResponse,
  StudentStatus,
  TeacherRequest,
  TeacherResponse,
  TeacherStatus,
} from '../models/people.models';
import { CourseAssignmentResponse } from '../models/academic.models';
import { toHttpParams } from './query-params';

export interface StudentQuery {
  page: number;
  size: number;
  search?: string;
  status?: StudentStatus;
  sectionId?: number;
  gradeId?: number;
}

@Injectable({ providedIn: 'root' })
export class PeopleService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  students(query: StudentQuery): Observable<PageResponse<StudentResponse>> {
    return this.http.get<PageResponse<StudentResponse>>(`${this.api}/students`, {
      params: toHttpParams({ ...query }),
    });
  }

  student(studentId: number): Observable<StudentResponse> {
    return this.http.get<StudentResponse>(`${this.api}/students/${studentId}`);
  }

  myStudentProfile(): Observable<StudentResponse> {
    return this.http.get<StudentResponse>(`${this.api}/students/me`);
  }

  studentEnrollments(studentId: number): Observable<EnrollmentResponse[]> {
    return this.http.get<EnrollmentResponse[]>(`${this.api}/students/${studentId}/enrollments`);
  }

  createStudent(request: StudentRequest): Observable<StudentResponse> {
    return this.http.post<StudentResponse>(`${this.api}/students`, request);
  }

  updateStudent(studentId: number, request: StudentRequest): Observable<StudentResponse> {
    return this.http.put<StudentResponse>(`${this.api}/students/${studentId}`, request);
  }

  changeStudentStatus(studentId: number, status: StudentStatus): Observable<StudentResponse> {
    return this.http.patch<StudentResponse>(
      `${this.api}/students/${studentId}/status`,
      {},
      { params: toHttpParams({ status }) },
    );
  }

  teachers(
    page: number,
    size: number,
    search?: string,
    status?: TeacherStatus,
  ): Observable<PageResponse<TeacherResponse>> {
    return this.http.get<PageResponse<TeacherResponse>>(`${this.api}/teachers`, {
      params: toHttpParams({ page, size, search, status }),
    });
  }

  activeTeachers(): Observable<TeacherResponse[]> {
    return this.http.get<TeacherResponse[]>(`${this.api}/teachers/active`);
  }

  teacher(teacherId: number): Observable<TeacherResponse> {
    return this.http.get<TeacherResponse>(`${this.api}/teachers/${teacherId}`);
  }

  myTeacherProfile(): Observable<TeacherResponse> {
    return this.http.get<TeacherResponse>(`${this.api}/teachers/me`);
  }

  teacherCourses(teacherId: number, academicYearId?: number): Observable<CourseAssignmentResponse[]> {
    return this.http.get<CourseAssignmentResponse[]>(
      `${this.api}/teachers/${teacherId}/course-assignments`,
      { params: toHttpParams({ academicYearId }) },
    );
  }

  createTeacher(request: TeacherRequest): Observable<TeacherResponse> {
    return this.http.post<TeacherResponse>(`${this.api}/teachers`, request);
  }

  updateTeacher(teacherId: number, request: TeacherRequest): Observable<TeacherResponse> {
    return this.http.put<TeacherResponse>(`${this.api}/teachers/${teacherId}`, request);
  }

  changeTeacherStatus(teacherId: number, status: TeacherStatus): Observable<TeacherResponse> {
    return this.http.patch<TeacherResponse>(
      `${this.api}/teachers/${teacherId}/status`,
      {},
      { params: toHttpParams({ status }) },
    );
  }

  enrollmentsBySection(sectionId: number): Observable<EnrollmentResponse[]> {
    return this.http.get<EnrollmentResponse[]>(`${this.api}/enrollments`, {
      params: toHttpParams({ sectionId }),
    });
  }

  enroll(studentId: number, sectionId: number): Observable<EnrollmentResponse> {
    return this.http.post<EnrollmentResponse>(
      `${this.api}/enrollments`,
      {},
      { params: toHttpParams({ studentId, sectionId }) },
    );
  }

  transfer(studentId: number, sectionId: number): Observable<EnrollmentResponse> {
    return this.http.patch<EnrollmentResponse>(
      `${this.api}/enrollments/transfer`,
      {},
      { params: toHttpParams({ studentId, sectionId }) },
    );
  }

  promotionPreview(
    sourceSectionId: number,
    targetAcademicYearId: number,
  ): Observable<PromotionPreviewResponse> {
    return this.http.get<PromotionPreviewResponse>(`${this.api}/promotions/preview`, {
      params: toHttpParams({ sourceSectionId, targetAcademicYearId }),
    });
  }

  promote(request: PromotionRequest): Observable<PromotionResultResponse> {
    return this.http.post<PromotionResultResponse>(`${this.api}/promotions`, request);
  }
}
