import type { Dayjs } from 'dayjs';
import type { ScheduleSessionDto } from '../types/schedule.types';
import {
  combineScheduleLocalDateTimeToUtcIso,
  formatScheduleLocalTimeRange,
  getScheduleLocalDateIso,
  getScheduleLocalTimeRange,
  parseUtcToScheduleDayjs,
} from './scheduleDateTime.utils';

export function getExistingSessionMinutes(session: ScheduleSessionDto) {
  const { start, end } = getScheduleLocalTimeRange(session.startDateTime, session.endDateTime);
  return {
    start: start.totalMinutes,
    end: end.totalMinutes,
    label: formatScheduleLocalTimeRange(session.startDateTime, session.endDateTime).replace(
      ' - ',
      '-'
    ),
  };
}

export function getExistingSessionDay(session: ScheduleSessionDto): number {
  return parseUtcToScheduleDayjs(session.startDateTime).day();
}

export function getSessionDateIso(session: ScheduleSessionDto): string | null {
  return getScheduleLocalDateIso(session.startDateTime);
}

/** Mirrors BE overlap rule: newStart < existingEnd && newEnd > existingStart */
export function findOverlappingSession(
  existingSessions: ScheduleSessionDto[],
  excludeSessionId: string,
  proposedStartUtc: string,
  proposedEndUtc: string
): ScheduleSessionDto | undefined {
  const proposedStart = new Date(proposedStartUtc).getTime();
  const proposedEnd = new Date(proposedEndUtc).getTime();
  if (Number.isNaN(proposedStart) || Number.isNaN(proposedEnd)) return undefined;

  return existingSessions.find((session) => {
    if (session.sessionId === excludeSessionId) return false;
    const existingStart = new Date(session.startDateTime).getTime();
    const existingEnd = new Date(session.endDateTime).getTime();
    if (Number.isNaN(existingStart) || Number.isNaN(existingEnd)) return false;
    return proposedStart < existingEnd && proposedEnd > existingStart;
  });
}

export function formatOverlapError(conflictingSession: ScheduleSessionDto): string {
  const timeLabel = getExistingSessionMinutes(conflictingSession).label;
  return `Giáo viên đã có buổi học khác (${conflictingSession.className}, ${timeLabel}) trong khoảng thời gian này. Lịch trên calendar chưa thay đổi. Vui lòng chọn giờ khác.`;
}

export function combineLocalDateTimeToUtcIso(date: Dayjs, time: Dayjs): string {
  return combineScheduleLocalDateTimeToUtcIso(date, time);
}

export {
  formatScheduleLocalTimeRange,
  getScheduleLocalTimeRange,
  parseUtcToScheduleDayjs,
} from './scheduleDateTime.utils';
