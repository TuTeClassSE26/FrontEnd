import type { ScheduleSessionDetailDto } from '../types/schedule.types';
import type { SessionDetailViewModel } from '../types/sessionDetail.types';
import { UNAVAILABLE_LABEL } from '../types/sessionDetail.types';
import {
  SCHEDULE_TIMEZONE,
  formatScheduleLocalTimeRange,
} from '../utils/scheduleDateTime.utils';
import { SESSION_VENUE_LABELS, venueValueOf } from '../utils/sessionVenue.utils';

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
  const venue = venueValueOf(session.location, session.meetingLink);
  const venueMode = venue.mode;
  const isOnline = venueMode !== 'offline';
  const formatDetail = venueMode === 'online'
    ? venue.meetingLink || 'Chưa có link buổi học'
    : venue.location || null;

  return {
    className: session.className,
    sessionLabel: null,
    title: buildTitle(session),
    lessonTitle: session.lesson?.title?.trim() ?? '',
    subjectLabel: session.subjectName?.trim()
      ? `Môn học: ${session.subjectName.trim()}`
      : UNAVAILABLE_LABEL,
    scheduleDateLabel: formatScheduleLocalDateLabel(session.startDateTime),
    scheduleTimeLabel: formatScheduleLocalTimeRange(
      session.startDateTime,
      session.endDateTime
    ).replace(' - ', ' – '),
    formatLabel: `Hình thức: ${SESSION_VENUE_LABELS[venueMode]}`,
    formatDetail,
    formatDetailLink: venueMode === 'online' && venue.meetingLink ? venue.meetingLink : null,
    formatMeetingLink: venueMode === 'hybrid' ? venue.meetingLink : null,
    isOnline,
    description: session.lesson?.contentSummary?.trim() || null,
    teacherNote: session.lesson?.teacherNote?.trim() || null,
    showTeacherNote: isTeacher && Boolean(session.lesson?.teacherNote?.trim()),
    isCancelled: session.status === 'Cancelled',
    cancellationReason: session.cancellationReason?.trim() || null,
    hasPattern: Boolean(session.patternId),
  };
}
