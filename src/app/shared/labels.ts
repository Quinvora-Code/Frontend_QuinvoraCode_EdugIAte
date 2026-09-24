import { BadgeTone } from './components/status-badge';
import { AssignmentStatus, SubmissionStatus } from '../core/models/assignment.models';
import { AttendanceStatus } from '../core/models/attendance.models';
import {
  AnnouncementAudience,
  AnnouncementPriority,
  AnnouncementStatus,
} from '../core/models/announcement.models';
import { EnrollmentStatus, StudentStatus, TeacherStatus } from '../core/models/people.models';
import { UserStatus } from '../core/models/identity.models';
import { AcademicYearStatus, Shift } from '../core/models/academic.models';

export interface LabelTone {
  label: string;
  tone: BadgeTone;
}

export const ASSIGNMENT_STATUS: Record<AssignmentStatus, LabelTone> = {
  DRAFT: { label: 'Borrador', tone: 'muted' },
  PUBLISHED: { label: 'Publicado', tone: 'success' },
  CLOSED: { label: 'Cerrado', tone: 'warning' },
  ARCHIVED: { label: 'Archivado', tone: 'neutral' },
};

export const SUBMISSION_STATUS: Record<SubmissionStatus, LabelTone> = {
  PENDING: { label: 'Pendiente', tone: 'warning' },
  SUBMITTED: { label: 'Entregado', tone: 'info' },
  GRADED: { label: 'Calificado', tone: 'success' },
  RETURNED: { label: 'Devuelto', tone: 'success' },
  MISSING: { label: 'No entregado', tone: 'danger' },
};

export const ATTENDANCE_STATUS: Record<AttendanceStatus, LabelTone> = {
  PRESENT: { label: 'Presente', tone: 'success' },
  LATE: { label: 'Tardanza', tone: 'warning' },
  ABSENT: { label: 'Falta', tone: 'danger' },
  JUSTIFIED: { label: 'Justificado', tone: 'info' },
};

export const ANNOUNCEMENT_STATUS: Record<AnnouncementStatus, LabelTone> = {
  DRAFT: { label: 'Borrador', tone: 'muted' },
  PUBLISHED: { label: 'Publicado', tone: 'success' },
  ARCHIVED: { label: 'Archivado', tone: 'neutral' },
};

export const ANNOUNCEMENT_PRIORITY: Record<AnnouncementPriority, LabelTone> = {
  LOW: { label: 'Baja', tone: 'muted' },
  NORMAL: { label: 'Normal', tone: 'neutral' },
  HIGH: { label: 'Alta', tone: 'warning' },
  URGENT: { label: 'Urgente', tone: 'danger' },
};

export const ANNOUNCEMENT_AUDIENCE: Record<AnnouncementAudience, string> = {
  ALL: 'Toda la institucion',
  TEACHERS: 'Solo docentes',
  STUDENTS: 'Solo alumnos',
  STAFF: 'Secretaria y direccion',
  CUSTOM: 'Destinatarios especificos',
};

export const STUDENT_STATUS: Record<StudentStatus, LabelTone> = {
  ACTIVE: { label: 'Activo', tone: 'success' },
  INACTIVE: { label: 'Inactivo', tone: 'muted' },
  GRADUATED: { label: 'Egresado', tone: 'info' },
  WITHDRAWN: { label: 'Retirado', tone: 'danger' },
};

export const TEACHER_STATUS: Record<TeacherStatus, LabelTone> = {
  ACTIVE: { label: 'Activo', tone: 'success' },
  INACTIVE: { label: 'Inactivo', tone: 'muted' },
};

export const ENROLLMENT_STATUS: Record<EnrollmentStatus, LabelTone> = {
  ACTIVE: { label: 'Vigente', tone: 'success' },
  TRANSFERRED: { label: 'Trasladado', tone: 'info' },
  WITHDRAWN: { label: 'Retirado', tone: 'danger' },
  CLOSED: { label: 'Cerrada', tone: 'muted' },
};

export const USER_STATUS: Record<UserStatus, LabelTone> = {
  ACTIVE: { label: 'Activo', tone: 'success' },
  INACTIVE: { label: 'Inactivo', tone: 'muted' },
  LOCKED: { label: 'Bloqueado', tone: 'danger' },
};

export const ACADEMIC_YEAR_STATUS: Record<AcademicYearStatus, LabelTone> = {
  PLANNING: { label: 'En planificacion', tone: 'warning' },
  ACTIVE: { label: 'Activo', tone: 'success' },
  CLOSED: { label: 'Cerrado', tone: 'muted' },
};

export const SHIFT_LABELS: Record<Shift, string> = {
  MANANA: 'Mañana',
  TARDE: 'Tarde',
  NOCHE: 'Noche',
};

export const DOCUMENT_TYPES = [
  { value: 'DNI', label: 'DNI' },
  { value: 'CARNET_EXTRANJERIA', label: 'Carnet de extranjeria' },
  { value: 'PASAPORTE', label: 'Pasaporte' },
  { value: 'CEDULA', label: 'Cedula' },
] as const;

export const GENDERS = [
  { value: 'MASCULINO', label: 'Masculino' },
  { value: 'FEMENINO', label: 'Femenino' },
  { value: 'OTRO', label: 'Otro' },
] as const;

export const DAYS = [
  { value: 'MONDAY', label: 'Lunes' },
  { value: 'TUESDAY', label: 'Martes' },
  { value: 'WEDNESDAY', label: 'Miercoles' },
  { value: 'THURSDAY', label: 'Jueves' },
  { value: 'FRIDAY', label: 'Viernes' },
  { value: 'SATURDAY', label: 'Sabado' },
] as const;
