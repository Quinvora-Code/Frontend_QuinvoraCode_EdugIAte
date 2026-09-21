import { AnnouncementResponse } from './announcement.models';
import { AssignmentResponse } from './assignment.models';
import { AttendanceSummaryResponse, TeacherClassResponse } from './attendance.models';
import { ScheduleSlotResponse } from './academic.models';

export interface StudentDashboardResponse {
  studentName: string;
  sectionName: string;
  academicYear: number;
  totalAssignments: number;
  pendingAssignments: number;
  submittedAssignments: number;
  missingAssignments: number;
  attendance: AttendanceSummaryResponse;
  approvedCount: number;
  failedCount: number;
  averageScore?: number;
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
  sectionOccupancy: SectionOccupancyResponse[];
  announcements: AnnouncementResponse[];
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
