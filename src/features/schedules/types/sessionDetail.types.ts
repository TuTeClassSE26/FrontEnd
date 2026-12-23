export const UNAVAILABLE_LABEL = 'Chưa khả dụng';

export type SessionStatusDialogMode = 'cancel' | 'restore';

// Future BE fields to wire in Phase C:
// - sessionNumber -> sessionLabel (`Buổi ${n}`)
// - comments, homework, tests, materials -> replace sidebar/main placeholders

export interface SessionDetailViewModel {
  className: string;
  sessionLabel: string | null;
  title: string;
  /** Raw lesson title, used to prefill the edit form. */
  lessonTitle: string;
  subjectLabel: string;
  scheduleDateLabel: string;
  scheduleTimeLabel: string;
  formatLabel: string;
  formatDetail: string | null;
  formatDetailLink: string | null;
  /** Online link of a hybrid session, shown under its address. */
  formatMeetingLink: string | null;
  isOnline: boolean;
  description: string | null;
  teacherNote: string | null;
  showTeacherNote: boolean;
  isCancelled: boolean;
  cancellationReason: string | null;
  hasPattern: boolean;
}
