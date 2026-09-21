import { RoleCode } from './identity.models';
import { FileResponse } from './assignment.models';

export type AnnouncementAudience = 'ALL' | 'TEACHERS' | 'STUDENTS' | 'STAFF' | 'CUSTOM';
export type AnnouncementStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type AnnouncementPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
export type AnnouncementTargetType = 'ROLE' | 'GRADE' | 'SECTION' | 'COURSE_ASSIGNMENT' | 'USER';

export interface AnnouncementTargetRequest {
  targetType: AnnouncementTargetType;
  targetId: number;
}

export interface AnnouncementTargetResponse {
  id: number;
  targetType: AnnouncementTargetType;
  targetId: number;
}

export interface AnnouncementRequest {
  title: string;
  content: string;
  audience: AnnouncementAudience;
  priority?: AnnouncementPriority | null;
  pinned: boolean;
  expiresAt?: string | null;
  targets?: AnnouncementTargetRequest[];
}

export interface AnnouncementResponse {
  id: number;
  title: string;
  content: string;
  image?: FileResponse;
  authorId: number;
  authorName: string;
  authorRole: RoleCode;
  audience: AnnouncementAudience;
  status: AnnouncementStatus;
  priority: AnnouncementPriority;
  pinned: boolean;
  publishedAt?: string;
  expiresAt?: string;
  read: boolean;
  targets: AnnouncementTargetResponse[];
}

export type NotificationType =
  | 'ANNOUNCEMENT'
  | 'ASSIGNMENT_PUBLISHED'
  | 'ASSIGNMENT_DUE_SOON'
  | 'SUBMISSION_RECEIVED'
  | 'SUBMISSION_GRADED'
  | 'ATTENDANCE_PENDING'
  | 'ACCOUNT';

export interface NotificationResponse {
  id: number;
  type: NotificationType;
  title: string;
  message?: string;
  referenceType?: string;
  referenceId?: number;
  read: boolean;
  createdAt: string;
}
