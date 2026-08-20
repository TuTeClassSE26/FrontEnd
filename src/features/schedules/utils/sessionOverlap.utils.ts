import type { Dayjs } from 'dayjs';
import type { ScheduleSessionDto } from '../types/schedule.types';
import {
  combineScheduleLocalDateTimeToUtcIso,
  formatScheduleLocalTimeRange,
  getScheduleLocalDateIso,
  getScheduleLocalTimeRange,
  parseUtcToScheduleDayjs,
} from './scheduleDateTime.utils';

export type SeriesOccurrenceSlot = {
  startUtc: string;
  endUtc: string;
};

export type BuildSeriesOccurrenceSlotsInput = {
  selectedDays: number[];
  seriesStartDate: Dayjs;
  seriesStartTime: Dayjs;
  seriesEndTime: Dayjs;
  repeatUntilType: 'Occurrences' | 'UntilDate';
  occurrences: number;
  seriesEndDate: Dayjs | null;
};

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
  return findSeriesOverlap(
    existingSessions,
    [{ startUtc: proposedStartUtc, endUtc: proposedEndUtc }],
    { excludeSessionId }
  );
}

/**
 * Expand a weekly series form into UTC slots (Vietnam civil date+time → UTC ISO),
 * matching single-session PATCH conversion via combineScheduleLocalDateTimeToUtcIso.
 */
export function buildSeriesOccurrenceSlots(
  input: BuildSeriesOccurrenceSlotsInput
): SeriesOccurrenceSlot[] {
  const {
    selectedDays,
    seriesStartDate,
    seriesStartTime,
    seriesEndTime,
    repeatUntilType,
    occurrences,
    seriesEndDate,
  } = input;

  if (selectedDays.length === 0) return [];

  const daySet = new Set(selectedDays);
  const slots: SeriesOccurrenceSlot[] = [];
  const startDay = seriesStartDate.startOf('day');
  const untilDay =
    repeatUntilType === 'UntilDate' && seriesEndDate
      ? seriesEndDate.startOf('day')
      : null;
  const targetCount =
    repeatUntilType === 'Occurrences'
      ? Math.min(Math.max(occurrences, 1), 50)
      : Number.POSITIVE_INFINITY;

  // Cap scan window (~26 weeks) to mirror BE generation limits.
  const maxScanDays = 26 * 7;
  let cursor = startDay;

  for (let i = 0; i < maxScanDays; i += 1) {
    if (untilDay && cursor.isAfter(untilDay, 'day')) break;
    if (slots.length >= targetCount) break;

    if (daySet.has(cursor.day())) {
      slots.push({
        startUtc: combineScheduleLocalDateTimeToUtcIso(cursor, seriesStartTime),
        endUtc: combineScheduleLocalDateTimeToUtcIso(cursor, seriesEndTime),
      });
    }

    cursor = cursor.add(1, 'day');
  }

  return slots;
}

export function findSeriesOverlap(
  existingSessions: ScheduleSessionDto[],
  slots: SeriesOccurrenceSlot[],
  options: { excludeSessionId?: string; excludePatternId?: string | null } = {}
): ScheduleSessionDto | undefined {
  const { excludeSessionId, excludePatternId } = options;

  for (const slot of slots) {
    const proposedStart = new Date(slot.startUtc).getTime();
    const proposedEnd = new Date(slot.endUtc).getTime();
    if (Number.isNaN(proposedStart) || Number.isNaN(proposedEnd)) continue;

    const conflict = existingSessions.find((session) => {
      if (excludeSessionId && session.sessionId === excludeSessionId) return false;
      if (excludePatternId && session.patternId === excludePatternId) return false;

      const existingStart = new Date(session.startDateTime).getTime();
      const existingEnd = new Date(session.endDateTime).getTime();
      if (Number.isNaN(existingStart) || Number.isNaN(existingEnd)) return false;

      return proposedStart < existingEnd && proposedEnd > existingStart;
    });

    if (conflict) return conflict;
  }

  return undefined;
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
