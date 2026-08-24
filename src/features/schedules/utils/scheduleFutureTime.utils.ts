import type { Dayjs } from 'dayjs';

export const SCHEDULE_SLOT_MINUTES = 15;

export function getNextFutureScheduleSlot(now: Dayjs): Dayjs {
  const minutesToAdd = SCHEDULE_SLOT_MINUTES - (now.minute() % SCHEDULE_SLOT_MINUTES);
  return now.add(minutesToAdd, 'minute').second(0).millisecond(0);
}

export function combineScheduleDateAndTime(date: Dayjs, time: Dayjs): Dayjs {
  return date
    .hour(time.hour())
    .minute(time.minute())
    .second(0)
    .millisecond(0);
}

export function isFutureScheduleStart(date: Dayjs, time: Dayjs, now: Dayjs): boolean {
  return !combineScheduleDateAndTime(date, time).isBefore(getNextFutureScheduleSlot(now));
}

export function canFitScheduleToday(now: Dayjs, durationMinutes: number): boolean {
  const nextSlot = getNextFutureScheduleSlot(now);
  return nextSlot.isSame(now, 'day') &&
    nextSlot.add(durationMinutes, 'minute').isSame(now, 'day');
}
