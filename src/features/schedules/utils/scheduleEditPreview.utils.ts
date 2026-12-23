import dayjs, { type Dayjs } from 'dayjs';
import type { CalendarPreviewSlot } from '../types/scheduleEdit.types';
import type { ScheduleSessionDto } from '../types/schedule.types';
import { parseUtcToScheduleDayjs } from './scheduleDateTime.utils';

export function getOccurrenceDatesForDays(
  startDate: Dayjs,
  weekdays: number[],
  repeatType: string,
  occurrences: number,
  endDate: Dayjs | null,
): Dayjs[] {
  const seen = new Set<string>();
  const dates: Dayjs[] = [];
  for (const weekday of weekdays) {
    for (const date of getOccurrenceDates(startDate, weekday, repeatType, occurrences, endDate)) {
      const key = date.format('YYYY-MM-DD');
      if (seen.has(key)) continue;
      seen.add(key);
      dates.push(date);
    }
  }
  dates.sort((left, right) => left.valueOf() - right.valueOf());
  return dates;
}

export function getOccurrenceDates(startDate: Dayjs, weekday: number, repeatType: string, occurrences: number, endDate: Dayjs | null): Dayjs[] {
  const offset = (weekday - startDate.day() + 7) % 7;
  let current = startDate.startOf('day').add(offset, 'day');
  const dates: Dayjs[] = [];
  const max = repeatType === 'UntilDate' ? 50 : Math.min(Math.max(occurrences, 1), 50);
  while (dates.length < max && (!endDate || !current.isAfter(endDate, 'day'))) {
    dates.push(current);
    current = current.add(7, 'day');
  }
  return dates;
}

export function getAffectedOccurrenceDates(occurrenceDates: Dayjs[], effectiveFrom: Dayjs): Dayjs[] {
  return occurrenceDates.filter((item) => !item.isBefore(effectiveFrom, 'day'));
}

export function buildPreviewSlots(dates: Dayjs[], startTime: Dayjs, endTime: Dayjs): CalendarPreviewSlot[] {
  const startMinutes = startTime.hour() * 60 + startTime.minute();
  const endMinutes = endTime.hour() * 60 + endTime.minute();
  return dates.map((date) => ({ dateIso: date.format('YYYY-MM-DD'), startMinutes, endMinutes }));
}

export function sessionsOverlap(candidate: ScheduleSessionDto, date: Dayjs, start: Dayjs, end: Dayjs): boolean {
  const candidateStart = parseUtcToScheduleDayjs(candidate.startDateTime);
  const candidateEnd = parseUtcToScheduleDayjs(candidate.endDateTime);
  return candidateStart.isSame(date, 'day') && candidateStart.isBefore(end) && candidateEnd.isAfter(start);
}

export function getPreviewConflicts(
  sessions: ScheduleSessionDto[],
  affectedDates: Dayjs[],
  startTime: Dayjs,
  endTime: Dayjs,
  options: { scope: 'single' | 'pattern'; sessionId: string; patternId: string | null; effectiveFrom: Dayjs },
): ScheduleSessionDto[] {
  return sessions.filter((candidate) => {
    if (candidate.sessionId === options.sessionId) return false;
    const candidateDate = parseUtcToScheduleDayjs(candidate.startDateTime);
    if (options.scope === 'pattern' && options.patternId && candidate.patternId === options.patternId && candidate.status === 'Scheduled' && !candidateDate.isBefore(options.effectiveFrom, 'day')) return false;
    return affectedDates.some((affectedDate) => sessionsOverlap(
      candidate,
      affectedDate,
      affectedDate.hour(startTime.hour()).minute(startTime.minute()),
      affectedDate.hour(endTime.hour()).minute(endTime.minute()),
    ));
  });
}

export function parseScheduleDateOnly(value: string | null | undefined, fallback: Dayjs): Dayjs {
  const parsed = value ? dayjs(value.slice(0, 10), 'YYYY-MM-DD', true) : fallback;
  return parsed.isValid() ? parsed : fallback;
}
