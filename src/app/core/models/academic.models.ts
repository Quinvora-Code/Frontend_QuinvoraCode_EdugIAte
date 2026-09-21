export type AcademicYearStatus = 'PLANNING' | 'ACTIVE' | 'CLOSED';
export type EducationLevel = 'PRIMARIA' | 'SECUNDARIA';
export type Shift = 'MANANA' | 'TARDE' | 'NOCHE';
export type DayOfWeek =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export interface AcademicPeriodRequest {
  name: string;
  ordinal: number;
  startDate: string;
  endDate: string;
}

export interface AcademicPeriodResponse {
  id: number;
  academicYearId: number;
  name: string;
  ordinal: number;
  startDate: string;
  endDate: string;
  current: boolean;
}

export interface AcademicYearRequest {
  year: number;
  name?: string | null;
  startDate: string;
  endDate: string;
}

export interface AcademicYearResponse {
  id: number;
  year: number;
  name: string;
  startDate: string;
  endDate: string;
  status: AcademicYearStatus;
  periods: AcademicPeriodResponse[];
}

export interface GradeResponse {
  id: number;
  code: string;
  name: string;
  level: EducationLevel;
  ordinal: number;
  active: boolean;
}

export interface CourseRequest {
  code: string;
  name: string;
  description?: string | null;
  area?: string | null;
}

export interface CourseResponse {
  id: number;
  code: string;
  name: string;
  description?: string;
  area?: string;
  active: boolean;
}

export interface SectionRequest {
  academicYearId: number;
  gradeId: number;
  name: string;
  capacity: number;
  room?: string | null;
  floor?: string | null;
  shift: Shift;
  tutorTeacherId?: number | null;
}

export interface SectionResponse {
  id: number;
  academicYearId: number;
  year: number;
  gradeId: number;
  gradeName: string;
  gradeOrdinal: number;
  name: string;
  displayName: string;
  capacity: number;
  enrolledCount: number;
  room?: string;
  floor?: string;
  shift: Shift;
  tutorTeacherId?: number;
  tutorName?: string;
  active: boolean;
}

export interface CourseAssignmentRequest {
  sectionId: number;
  courseId: number;
  teacherId: number;
  weeklyHours: number;
}

export interface CourseAssignmentResponse {
  id: number;
  sectionId: number;
  sectionName: string;
  gradeId: number;
  gradeName: string;
  courseId: number;
  courseCode: string;
  courseName: string;
  courseArea?: string;
  teacherId: number;
  teacherName: string;
  weeklyHours: number;
  active: boolean;
}

export interface ScheduleSlotRequest {
  courseAssignmentId: number;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  room?: string | null;
  floor?: string | null;
}

export interface ScheduleSlotResponse {
  id: number;
  courseAssignmentId: number;
  courseId: number;
  courseCode: string;
  courseName: string;
  sectionId: number;
  sectionName: string;
  gradeId: number;
  gradeName: string;
  teacherId: number;
  teacherName: string;
  dayOfWeek: DayOfWeek;
  dayLabel: string;
  startTime: string;
  endTime: string;
  room?: string;
  floor?: string;
}

export interface ScheduleDayResponse {
  dayOfWeek: DayOfWeek;
  label: string;
  slots: ScheduleSlotResponse[];
}

export interface WeeklyScheduleResponse {
  sectionId?: number;
  sectionName?: string;
  teacherId?: number;
  teacherName?: string;
  academicYear: number;
  days: ScheduleDayResponse[];
}
