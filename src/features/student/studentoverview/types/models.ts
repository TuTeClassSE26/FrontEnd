export type KpiTone = 'green' | 'amber' | 'rose' | 'blue' | 'violet';

export interface StudentClass {
  classId: string;
  className: string;
  subjectName?: string;
  gradeLevel?: string;
  teacherDisplayName?: string;
  enrollmentStatus?: string;
  status?: string;
}

export interface KpiMetric {
  available: boolean;
  value?: string | null;
  detail?: string | null;
  meta?: string | null;
}

export interface StudentOverviewKpis {
  grades?: KpiMetric;
  tuition?: KpiMetric;
  nextDueAssignment?: KpiMetric;
  nextSession?: KpiMetric;
  attendance?: KpiMetric;
}

export interface UpcomingScheduleItem {
  id: string;
  date: string;
  time: string;
  subject: string;
  teacher?: string;
}

export interface UpcomingAssignmentItem {
  id: string;
  title: string;
  label?: string;
  deadline?: string;
  meta?: string;
}

export interface StudentOverviewData {
  classId: string;
  className: string;
  subjectName?: string;
  gradeLevel?: string;
  teacherDisplayName?: string;
  kpis?: StudentOverviewKpis;
  upcomingSchedule?: UpcomingScheduleItem[];
  upcomingAssignments?: UpcomingAssignmentItem[];
}

export interface StudentOverviewResponse {
  selectedClassId?: string;
  classes?: StudentClass[];
  overview?: StudentOverviewData | null;
}

export type JoinPreviewStatus = 'Available' | 'AlreadyJoined' | 'Pending';
export type EnrollmentStatus = 'Active' | 'Pending';

export interface JoinClassRequest {
  invitation: string;
}

export interface JoinClassPreviewDto {
  classId: string;
  className: string;
  subjectName: string;
  gradeLevel: string;
  teacherDisplayName: string;
  imageUrl: string | null;
  requireStudentApproval: boolean;
  status: JoinPreviewStatus;
}

export interface JoinClassResultDto {
  classId: string;
  classStudentId: string;
  studentId: string;
  className: string;
  enrollmentStatus: EnrollmentStatus;
  joinedAt: string;
}

export type JoinClassResponse = JoinClassResultDto;

export function isPendingEnrollmentStatus(status?: string | null): boolean {
  return status?.trim().toLowerCase() === 'pending';
}

export interface ClassTeacherMember {
  teacherId: string;
  userId: string;
  fullName: string;
  avatarUrl?: string | null;
}

export interface ClassStudentMember {
  studentId: string;
  userId: string;
  fullName: string;
  avatarUrl?: string | null;
  joinedAt: string;
}

export interface ClassMembersResponse {
  classId: string;
  className: string;
  teacher: ClassTeacherMember;
  students: ClassStudentMember[];
  totalStudents: number;
}

export interface StudentGradeItem {
  studentId: string;
  studentName: string;
  gradesSummary?: {
    available: boolean;
    averageGrade?: string | number | null;
    detail?: string | null;
  };
}

export interface ClassGradesResponse {
  classId: string;
  className: string;
  allowStudentViewGrades: boolean;
  grades: StudentGradeItem[];
}
