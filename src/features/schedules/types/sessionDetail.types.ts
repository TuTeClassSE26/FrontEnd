export const UNAVAILABLE_LABEL = 'Chưa khả dụng';

export type SessionStatusDialogMode = 'cancel' | 'restore';

// Future BE fields to wire in Phase C:
// - sessionNumber -> sessionLabel (`Buổi ${n}`)
// - attendanceSummary -> attendanceLabel (`Điểm danh: ${present}/${total} học sinh`)
// - comments, homework, tests, materials -> replace sidebar/main placeholders

export interface SessionDetailViewModel {
  className: string;
  sessionLabel: string | null;
  title: string;
  subjectLabel: string;
  attendanceLabel: string;
  scheduleDateLabel: string;
  scheduleTimeLabel: string;
  formatLabel: string;
  formatDetail: string | null;
  formatDetailLink: string | null;
  isOnline: boolean;
  description: string | null;
  teacherNote: string | null;
  showTeacherNote: boolean;
  isCancelled: boolean;
  cancellationReason: string | null;
  hasPattern: boolean;
}
