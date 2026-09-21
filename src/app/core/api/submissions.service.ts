import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MessageResponse, PageResponse } from '../models/api.models';
import {
  AttachmentResponse,
  GradeSubmissionRequest,
  LinkAttachmentRequest,
  QuizAttemptResponse,
  SubmissionResponse,
  SubmissionStatus,
  SubmitQuizAttemptRequest,
  SubmitRequest,
} from '../models/assignment.models';
import { toHttpParams } from './query-params';

@Injectable({ providedIn: 'root' })
export class SubmissionsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/submissions`;

  mine(
    page: number,
    size: number,
    status?: SubmissionStatus,
  ): Observable<PageResponse<SubmissionResponse>> {
    return this.http.get<PageResponse<SubmissionResponse>>(`${this.baseUrl}/me`, {
      params: toHttpParams({ page, size, status }),
    });
  }

  mySubmission(assignmentId: number): Observable<SubmissionResponse> {
    return this.http.get<SubmissionResponse>(`${this.baseUrl}/me/assignments/${assignmentId}`);
  }

  byAssignment(assignmentId: number, status?: SubmissionStatus): Observable<SubmissionResponse[]> {
    return this.http.get<SubmissionResponse[]>(`${this.baseUrl}/assignments/${assignmentId}`, {
      params: toHttpParams({ status }),
    });
  }

  get(submissionId: number): Observable<SubmissionResponse> {
    return this.http.get<SubmissionResponse>(`${this.baseUrl}/${submissionId}`);
  }

  addFile(submissionId: number, file: File, label?: string): Observable<AttachmentResponse> {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<AttachmentResponse>(`${this.baseUrl}/${submissionId}/files`, body, {
      params: toHttpParams({ label }),
    });
  }

  addLink(submissionId: number, request: LinkAttachmentRequest): Observable<AttachmentResponse> {
    return this.http.post<AttachmentResponse>(`${this.baseUrl}/${submissionId}/links`, request);
  }

  removeAttachment(submissionId: number, attachmentId: number): Observable<MessageResponse> {
    return this.http.delete<MessageResponse>(
      `${this.baseUrl}/${submissionId}/attachments/${attachmentId}`,
    );
  }

  submit(submissionId: number, request: SubmitRequest): Observable<SubmissionResponse> {
    return this.http.post<SubmissionResponse>(`${this.baseUrl}/${submissionId}/submit`, request);
  }

  grade(submissionId: number, request: GradeSubmissionRequest): Observable<SubmissionResponse> {
    return this.http.patch<SubmissionResponse>(`${this.baseUrl}/${submissionId}/grade`, request);
  }

  startAttempt(assignmentId: number): Observable<QuizAttemptResponse> {
    return this.http.post<QuizAttemptResponse>(
      `${this.baseUrl}/quizzes/${assignmentId}/attempts`,
      {},
    );
  }

  submitAttempt(
    attemptId: number,
    request: SubmitQuizAttemptRequest,
  ): Observable<QuizAttemptResponse> {
    return this.http.post<QuizAttemptResponse>(
      `${this.baseUrl}/quizzes/attempts/${attemptId}/submit`,
      request,
    );
  }

  myAttempts(assignmentId: number): Observable<QuizAttemptResponse[]> {
    return this.http.get<QuizAttemptResponse[]>(`${this.baseUrl}/quizzes/${assignmentId}/attempts`);
  }
}
