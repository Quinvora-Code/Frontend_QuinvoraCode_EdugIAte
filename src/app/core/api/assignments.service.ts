import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MessageResponse, PageResponse } from '../models/api.models';
import {
  AssignmentRequest,
  AssignmentResponse,
  AssignmentStatus,
  AttachmentResponse,
  LinkAttachmentRequest,
  QuizRequest,
  QuizResponse,
} from '../models/assignment.models';
import { toHttpParams } from './query-params';

@Injectable({ providedIn: 'root' })
export class AssignmentsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/assignments`;

  forTeacher(
    page: number,
    size: number,
    courseAssignmentId?: number,
    status?: AssignmentStatus,
  ): Observable<PageResponse<AssignmentResponse>> {
    return this.http.get<PageResponse<AssignmentResponse>>(this.baseUrl, {
      params: toHttpParams({ page, size, courseAssignmentId, status }),
    });
  }

  forStudent(
    page: number,
    size: number,
    courseAssignmentId?: number,
  ): Observable<PageResponse<AssignmentResponse>> {
    return this.http.get<PageResponse<AssignmentResponse>>(`${this.baseUrl}/me`, {
      params: toHttpParams({ page, size, courseAssignmentId }),
    });
  }

  get(assignmentId: number): Observable<AssignmentResponse> {
    return this.http.get<AssignmentResponse>(`${this.baseUrl}/${assignmentId}`);
  }

  create(request: AssignmentRequest): Observable<AssignmentResponse> {
    return this.http.post<AssignmentResponse>(this.baseUrl, request);
  }

  update(assignmentId: number, request: AssignmentRequest): Observable<AssignmentResponse> {
    return this.http.put<AssignmentResponse>(`${this.baseUrl}/${assignmentId}`, request);
  }

  publish(assignmentId: number): Observable<AssignmentResponse> {
    return this.http.patch<AssignmentResponse>(`${this.baseUrl}/${assignmentId}/publish`, {});
  }

  close(assignmentId: number): Observable<AssignmentResponse> {
    return this.http.patch<AssignmentResponse>(`${this.baseUrl}/${assignmentId}/close`, {});
  }

  remove(assignmentId: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.baseUrl}/${assignmentId}`);
  }

  addFile(assignmentId: number, file: File, label?: string): Observable<AttachmentResponse> {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<AttachmentResponse>(
      `${this.baseUrl}/${assignmentId}/attachments/files`,
      body,
      { params: toHttpParams({ label }) },
    );
  }

  addLink(assignmentId: number, request: LinkAttachmentRequest): Observable<AttachmentResponse> {
    return this.http.post<AttachmentResponse>(
      `${this.baseUrl}/${assignmentId}/attachments/links`,
      request,
    );
  }

  removeAttachment(assignmentId: number, attachmentId: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(
      `${this.baseUrl}/${assignmentId}/attachments/${attachmentId}`,
    );
  }

  quiz(assignmentId: number): Observable<QuizResponse> {
    return this.http.get<QuizResponse>(`${this.baseUrl}/${assignmentId}/quiz`);
  }

  quizPreview(assignmentId: number): Observable<QuizResponse> {
    return this.http.get<QuizResponse>(`${this.baseUrl}/${assignmentId}/quiz/preview`);
  }

  saveQuiz(assignmentId: number, request: QuizRequest): Observable<QuizResponse> {
    return this.http.put<QuizResponse>(`${this.baseUrl}/${assignmentId}/quiz`, request);
  }

  deleteQuiz(assignmentId: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(`${this.baseUrl}/${assignmentId}/quiz`);
  }
}
