import { AnnouncementResponse } from './announcement.models';
import { AssignmentResponse } from './assignment.models';
import { AttendanceSummaryResponse, TeacherClassResponse } from './attendance.models';
import { ScheduleSlotResponse } from './academic.models';

export interface ChartPoint {
  label: string;
  value: number;
}

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface StudentPerformanceResponse {
  studentId: number;
  code: string;
  name: string;
  section: string;
  present: number;
  late: number;
  absent: number;
  justified: number;
  totalSessions: number;
  attendanceRate?: number;
  averageScore?: number;
  gradedCount: number;
  delivered: number;
  assigned: number;
  deliveryRate?: number;
  riskLevel: RiskLevel;
  reasons: string[];
}

export interface AssignmentProgressResponse {
  title: string;
  course: string;
  submitted: number;
  graded: number;
  pending: number;
}

export interface AttendanceOverviewResponse {
  todayRate?: number;
  thisWeekRate?: number;
  lastWeekRate?: number;
  weekDelta?: number;
  sessionsScheduledToday: number;
  sessionsTakenToday: number;
}

export interface SubmissionOverviewResponse {
  total: number;
  delivered: number;
  graded: number;
  deliveryRate: number;
  gradedRate: number;
}

export interface StudentDashboardResponse {
  studentName: string;
  sectionName: string;
  academicYear: number;
  totalAssignments: number;
  pendingAssignments: number;
  submittedAssignments: number;
  missingAssignments: number;
  completionRate: number;
  attendance: AttendanceSummaryResponse;
  approvedCount: number;
  failedCount: number;
  averageScore?: number;
  sectionAverageScore?: number;
  attendanceTrend: ChartPoint[];
  courseAverages: ChartPoint[];
  gradeBands: ChartPoint[];
  performance?: StudentPerformanceResponse;
  todayClasses: ScheduleSlotResponse[];
  upcomingAssignments: AssignmentResponse[];
  announcements: AnnouncementResponse[];
}

export interface TeacherDashboardResponse {
  teacherName?: string;
  academicYear: number;
  assignedCourses: number;
  assignedSections: number;
  totalStudents: number;
  publishedAssignments: number;
  draftAssignments: number;
  submissionsPendingReview: number;
  pendingAttendanceSessions: number;
  attendanceRate?: number;
  averageScore?: number;
  atRiskCount: number;
  watchCount: number;
  sectionAttendance: ChartPoint[];
  attendanceTrend: ChartPoint[];
  gradeBands: ChartPoint[];
  assignmentProgress: AssignmentProgressResponse[];
  studentsAtRisk: StudentPerformanceResponse[];
  todayClasses: TeacherClassResponse[];
  announcements: AnnouncementResponse[];
}

export interface SectionOccupancyResponse {
  sectionId: number;
  sectionName: string;
  gradeName: string;
  capacity: number;
  enrolled: number;
  occupancyRate: number;
}

export interface AuditLogResponse {
  id: number;
  userId?: number;
  username?: string;
  action: string;
  entityType?: string;
  entityId?: number;
  detail?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface AdminDashboardResponse {
  academicYear: number;
  academicYearStatus: string;
  activeStudents: number;
  inactiveStudents: number;
  activeTeachers: number;
  sections: number;
  activeCourses: number;
  enrollments: number;
  publishedAnnouncements: number;
  usersTotal: number;
  averageScore?: number;
  atRiskCount: number;
  watchCount: number;
  attendanceOverview: AttendanceOverviewResponse;
  submissionOverview: SubmissionOverviewResponse;
  attendanceTrend: ChartPoint[];
  attendanceByGrade: ChartPoint[];
  enrollmentByGrade: ChartPoint[];
  genderDistribution: ChartPoint[];
  gradeBands: ChartPoint[];
  teacherWorkload: ChartPoint[];
  sectionOccupancy: SectionOccupancyResponse[];
  studentsAtRisk: StudentPerformanceResponse[];
  recentActivity: AuditLogResponse[];
  announcements: AnnouncementResponse[];
}

export interface SectionReportResponse {
  sectionId: number;
  sectionName: string;
  tutorName?: string;
  studentCount: number;
  attendanceRate?: number;
  averageScore?: number;
  deliveryRate?: number;
  atRiskCount: number;
  watchCount: number;
  totalAbsences: number;
  totalLates: number;
  courseAverages: ChartPoint[];
  gradeBands: ChartPoint[];
  riskDistribution: ChartPoint[];
  students: StudentPerformanceResponse[];
}

export interface ReportSectionOption {
  id: number;
  code: string;
  label: string;
}
