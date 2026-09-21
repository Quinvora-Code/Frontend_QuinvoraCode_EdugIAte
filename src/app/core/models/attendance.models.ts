export type AttendanceStatus = 'PRESENT' | 'LATE' | 'ABSENT' | 'JUSTIFIED';
export type AttendanceSessionStatus = 'OPEN' | 'TAKEN' | 'CLOSED';
export type ClassState = 'REALIZADO' | 'EN_CURSO' | 'POR_EMPEZAR';

export interface AttendanceSettingsRequest {
  lateToleranceMinutes: number;
  editWindowMinutes: number;
  postWindowEditLimit: number;
  allowBackdatedSessions: boolean;
  backdateLimitDays: number;
}

export interface AttendanceSettingsResponse {
  id: number;
  academicYearId: number;
  academicYear: number;
  lateToleranceMinutes: number;
  editWindowMinutes: number;
  postWindowEditLimit: number;
  allowBackdatedSessions: boolean;
  backdateLimitDays: number;
}

export interface AttendanceRecordRequest {
  studentId: number;
  status: AttendanceStatus;
  remarks?: string | null;
  minutesLate?: number | null;
}

export interface SaveAttendanceRequest {
  records: AttendanceRecordRequest[];
  reason?: string | null;
}

export interface OpenAttendanceSessionRequest {
  courseAssignmentId: number;
  scheduleSlotId?: number | null;
  sessionDate: string;
}

export interface AttendanceRecordResponse {
  id: number;
  studentId: number;
  studentCode: string;
  studentName: string;
  status: AttendanceStatus;
  remarks?: string;
  minutesLate?: number;
  markedAt: string;
}

export interface AttendanceSummaryResponse {
  total: number;
  present: number;
  late: number;
  absent: number;
  justified: number;
  attendanceRate: number;
  absenceRate: number;
}

export interface AttendanceSessionResponse {
  id: number;
  courseAssignmentId: number;
  courseId: number;
  courseName: string;
  sectionId: number;
  sectionName: string;
  gradeName: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  status: AttendanceSessionStatus;
  takenByName?: string;
  takenAt?: string;
  editable: boolean;
  withinLiveWindow: boolean;
  remainingEdits?: number;
  editWindowEndsAt: string;
  summary: AttendanceSummaryResponse;
  records: AttendanceRecordResponse[];
}

export interface TeacherClassResponse {
  scheduleSlotId: number;
  courseAssignmentId: number;
  courseId: number;
  courseName: string;
  sectionId: number;
  sectionName: string;
  gradeName: string;
  room?: string;
  floor?: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  attendanceSessionId?: number;
  attendanceTaken: boolean;
  state: ClassState;
}

export interface StudentAttendanceItemResponse {
  recordId: number;
  courseAssignmentId: number;
  courseName: string;
  sessionDate: string;
  startTime: string;
  status: AttendanceStatus;
  minutesLate?: number;
  remarks?: string;
}

export interface StudentAttendanceResponse {
  studentId: number;
  studentName?: string;
  summary: AttendanceSummaryResponse;
  records: StudentAttendanceItemResponse[];
}
