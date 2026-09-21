import { PersonRequest, PersonResponse } from './identity.models';

export type StudentStatus = 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'WITHDRAWN';
export type TeacherStatus = 'ACTIVE' | 'INACTIVE';
export type EnrollmentStatus = 'ACTIVE' | 'TRANSFERRED' | 'WITHDRAWN' | 'CLOSED';
export type FinalResult = 'PROMOTED' | 'RETAINED' | 'PENDING';

export interface StudentRequest {
  person: PersonRequest;
  admissionDate?: string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  guardianEmail?: string | null;
  guardianRelationship?: string | null;
  observations?: string | null;
  sectionId?: number | null;
  createCredentials?: boolean | null;
}

export interface StudentResponse {
  id: number;
  studentCode: string;
  status: StudentStatus;
  admissionDate?: string;
  person: PersonResponse;
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  guardianRelationship?: string;
  observations?: string;
  sectionId?: number;
  sectionName?: string;
  gradeId?: number;
  gradeName?: string;
  academicYear?: number;
  userId?: number;
  username?: string;
}

export interface TeacherRequest {
  person: PersonRequest;
  specialty?: string | null;
  hireDate?: string | null;
  createCredentials?: boolean | null;
}

export interface TeacherResponse {
  id: number;
  teacherCode: string;
  status: TeacherStatus;
  specialty?: string;
  hireDate?: string;
  person: PersonResponse;
  assignedCourses: number;
  userId?: number;
  username?: string;
}

export interface EnrollmentResponse {
  id: number;
  studentId: number;
  studentCode: string;
  studentName: string;
  sectionId: number;
  sectionName: string;
  gradeId: number;
  gradeName: string;
  academicYearId: number;
  year: number;
  enrollmentDate: string;
  status: EnrollmentStatus;
  finalResult?: FinalResult;
}

export interface PromotionCandidateResponse {
  studentId: number;
  studentCode: string;
  fullName: string;
  enrollmentId: number;
  attendanceRate?: number;
  averageScore?: number;
}

export interface PromotionPreviewResponse {
  sourceSection: import('./academic.models').SectionResponse;
  suggestedTargetSections: import('./academic.models').SectionResponse[];
  candidates: PromotionCandidateResponse[];
}

export interface PromotionRequest {
  sourceSectionId: number;
  targetSectionId: number;
  promotedStudentIds?: number[];
  retainedStudentIds?: number[];
  retainedSectionId?: number | null;
  notes?: string | null;
}

export interface PromotionResultResponse {
  batchId: number;
  sourceSectionName: string;
  targetSectionName: string;
  promotedCount: number;
  retainedCount: number;
  executedAt: string;
  warnings: string[];
}
