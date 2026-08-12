export type KpiTone = 'green' | 'amber' | 'rose' | 'blue' | 'violet';

export interface StudentClass {
  classId: string;
  className: string;
  subjectName?: string;
  gradeLevel?: string;
  teacherDisplayName?: string;
  enrollmentStatus?: string;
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

export interface StudyPlanItem {
  id: string;
  text: string;
  completed?: boolean;
}

export interface StudyPlanData {
  available?: boolean;
  items?: (string | StudyPlanItem)[];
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
  studyPlan?: StudyPlanData;
}

export interface StudentOverviewResponse {
  selectedClassId?: string;
  classes?: StudentClass[];
  overview?: StudentOverviewData | null;
}

export interface JoinClassResponse {
  classId: string;
  classStudentId: string;
  studentId: string;
  className: string;
  enrollmentStatus: string;
  joinedAt: string;
}
