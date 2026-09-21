export type AssignmentType = 'FILE_UPLOAD' | 'QUIZ' | 'LINK' | 'MIXED';
export type AssignmentStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED';
export type QuestionType = 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'OPEN_TEXT';
export type AttachmentType = 'FILE' | 'LINK';
export type SubmissionStatus = 'PENDING' | 'SUBMITTED' | 'GRADED' | 'RETURNED' | 'MISSING';
export type AttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'EXPIRED';

export interface FileResponse {
  id: number;
  originalName: string;
  contentType: string;
  extension: string;
  sizeBytes: number;
  downloadUrl: string;
}

export interface AttachmentResponse {
  id: number;
  type: AttachmentType;
  label?: string;
  url?: string;
  file?: FileResponse;
}

export interface LinkAttachmentRequest {
  url: string;
  label?: string | null;
}

export interface AssignmentRequest {
  courseAssignmentId: number;
  academicPeriodId?: number | null;
  title: string;
  description?: string | null;
  type: AssignmentType;
  maxScore: number;
  startDate: string;
  dueDate: string;
  allowLate: boolean;
  latePenaltyPercent?: number | null;
  links?: LinkAttachmentRequest[];
}

export interface AssignmentStatsResponse {
  totalStudents: number;
  submitted: number;
  graded: number;
  pending: number;
  late: number;
  averageScore?: number;
}

export interface AssignmentResponse {
  id: number;
  courseAssignmentId: number;
  courseId: number;
  courseName: string;
  sectionId: number;
  sectionName: string;
  gradeName: string;
  teacherId: number;
  teacherName: string;
  academicPeriodId?: number;
  academicPeriodName?: string;
  title: string;
  description?: string;
  type: AssignmentType;
  maxScore: number;
  startDate: string;
  dueDate: string;
  allowLate: boolean;
  latePenaltyPercent: number;
  status: AssignmentStatus;
  publishedAt?: string;
  openForSubmission: boolean;
  hasQuiz: boolean;
  attachments: AttachmentResponse[];
  stats?: AssignmentStatsResponse;
}

export interface QuizOptionRequest {
  ordinal: number;
  text: string;
  correct: boolean;
}

export interface QuizQuestionRequest {
  ordinal: number;
  statement: string;
  type: QuestionType;
  score: number;
  required: boolean;
  options?: QuizOptionRequest[];
}

export interface QuizRequest {
  timeLimitMinutes?: number | null;
  attemptsAllowed: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultsImmediately: boolean;
  questions: QuizQuestionRequest[];
}

export interface QuizOptionResponse {
  id: number;
  ordinal: number;
  text: string;
  correct?: boolean;
}

export interface QuizQuestionResponse {
  id: number;
  ordinal: number;
  statement: string;
  type: QuestionType;
  score: number;
  required: boolean;
  options: QuizOptionResponse[];
}

export interface QuizResponse {
  id: number;
  assignmentId: number;
  timeLimitMinutes?: number;
  attemptsAllowed: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultsImmediately: boolean;
  totalScore: number;
  questions: QuizQuestionResponse[];
}

export interface SubmissionResponse {
  id: number;
  assignmentId: number;
  assignmentTitle: string;
  assignmentType: AssignmentType;
  courseName: string;
  sectionName: string;
  maxScore: number;
  dueDate: string;
  openForSubmission: boolean;
  studentId: number;
  studentCode: string;
  studentName: string;
  status: SubmissionStatus;
  studentNote?: string;
  submittedAt?: string;
  late: boolean;
  score?: number;
  feedback?: string;
  gradedAt?: string;
  gradedByName?: string;
  attachments: AttachmentResponse[];
}

export interface SubmitRequest {
  studentNote?: string | null;
}

export interface GradeSubmissionRequest {
  score: number;
  feedback?: string | null;
  returnToStudent: boolean;
}

export interface QuizAnswerRequest {
  questionId: number;
  answerText?: string | null;
  selectedOptionIds?: number[];
}

export interface SubmitQuizAttemptRequest {
  answers: QuizAnswerRequest[];
}

export interface QuizAnswerResponse {
  id: number;
  questionId: number;
  statement: string;
  answerText?: string;
  selectedOptionIds: number[];
  scoreAwarded?: number;
  questionScore: number;
}

export interface QuizAttemptResponse {
  id: number;
  quizId: number;
  assignmentId: number;
  submissionId: number;
  attemptNumber: number;
  attemptsAllowed: number;
  timeLimitMinutes?: number;
  status: AttemptStatus;
  startedAt: string;
  expiresAt?: string;
  submittedAt?: string;
  score?: number;
  totalScore: number;
  requiresManualReview: boolean;
  answers: QuizAnswerResponse[];
}
