import type { ScheduleSessionDetailDto } from '../../types/schedule.types';
import {
  SCHEDULE_TIMEZONE,
  formatScheduleLocalTimeRange,
} from '../../utils/scheduleDateTime.utils';

export const UNAVAILABLE_LABEL = 'Chưa khả dụng';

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

function formatScheduleLocalDateLabel(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: SCHEDULE_TIMEZONE,
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso));
}

function buildTitle(session: ScheduleSessionDetailDto): string {
  const topic = session.lesson?.title?.trim();
  if (topic) return `Chi tiết buổi học – ${topic}`;
  return 'Chi tiết buổi học';
}

export function buildSessionDetailViewModel(
  session: ScheduleSessionDetailDto,
  isTeacher: boolean
): SessionDetailViewModel {
  const isOnline = Boolean(session.meetingLink?.trim());
  const formatDetail = isOnline
    ? session.meetingLink?.trim() ?? null
    : session.location?.trim() ?? null;

  return {
    className: session.className,
    sessionLabel: null,
    title: buildTitle(session),
    subjectLabel: session.subjectName?.trim()
      ? `Môn học: ${session.subjectName.trim()}`
      : UNAVAILABLE_LABEL,
    attendanceLabel: `Điểm danh: ${UNAVAILABLE_LABEL}`,
    scheduleDateLabel: formatScheduleLocalDateLabel(session.startDateTime),
    scheduleTimeLabel: formatScheduleLocalTimeRange(
      session.startDateTime,
      session.endDateTime
    ).replace(' - ', ' – '),
    formatLabel: isOnline ? 'Hình thức: Online' : 'Hình thức: Offline',
    formatDetail: formatDetail || null,
    formatDetailLink: isOnline && formatDetail ? formatDetail : null,
    isOnline,
    description: session.lesson?.contentSummary?.trim() || null,
    teacherNote: session.lesson?.teacherNote?.trim() || null,
    showTeacherNote: isTeacher && Boolean(session.lesson?.teacherNote?.trim()),
    isCancelled: session.status === 'Cancelled',
    cancellationReason: session.cancellationReason?.trim() || null,
    hasPattern: Boolean(session.patternId),
  };
}
