import dayjs, { type Dayjs } from 'dayjs';

export const SCHEDULE_TIMEZONE = 'Asia/Ho_Chi_Minh';

type ScheduleLocalParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

function getScheduleLocalParts(iso: string): ScheduleLocalParts | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;

  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: SCHEDULE_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? '0');

  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
  };
}

/** Parse UTC ISO instant to a dayjs representing Vietnam civil date/time. */
export function parseUtcToScheduleDayjs(iso?: string | null): Dayjs {
  if (!iso) return dayjs(Number.NaN);
  const parts = getScheduleLocalParts(iso);
  if (!parts) return dayjs(Number.NaN);

  return dayjs()
    .year(parts.year)
    .month(parts.month - 1)
    .date(parts.day)
    .hour(parts.hour)
    .minute(parts.minute)
    .second(0)
    .millisecond(0);
}

export function getScheduleLocalDateIso(iso: string): string | null {
  const parts = getScheduleLocalParts(iso);
  if (!parts) return null;
  const month = String(parts.month).padStart(2, '0');
  const day = String(parts.day).padStart(2, '0');
  return `${parts.year}-${month}-${day}`;
}

export function getScheduleLocalTimeRange(startIso: string, endIso: string) {
  const startParts = getScheduleLocalParts(startIso);
  const endParts = getScheduleLocalParts(endIso);
  const startHour = startParts?.hour ?? 0;
  const startMinute = startParts?.minute ?? 0;
  const endHour = endParts?.hour ?? 0;
  const endMinute = endParts?.minute ?? 0;

  return {
    start: {
      hour: startHour,
      minute: startMinute,
      totalMinutes: startHour * 60 + startMinute,
    },
    end: {
      hour: endHour,
      minute: endMinute,
      totalMinutes: endHour * 60 + endMinute,
    },
  };
}

export function formatScheduleLocalTimeRange(startIso: string, endIso: string): string {
  const startParts = getScheduleLocalParts(startIso);
  const endParts = getScheduleLocalParts(endIso);
  if (!startParts || !endParts) return '';

  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(startParts.hour)}:${pad(startParts.minute)} - ${pad(endParts.hour)}:${pad(endParts.minute)}`;
}

/** Combine Vietnam local date + time and serialize as UTC ISO for the API. */
export function combineScheduleLocalDateTimeToUtcIso(date: Dayjs, time: Dayjs): string {
  const dateStr = date.format('YYYY-MM-DD');
  const timeStr = time.format('HH:mm:ss');
  return new Date(`${dateStr}T${timeStr}+07:00`).toISOString();
}

/**
 * Given selected days of the week (1=Monday...7=Sunday or 0=Sunday...6=Saturday),
 * find the chronologically earliest date in the target week corresponding to the selected days.
 */
export function getEarliestDateFromSelectedDays(selectedDays: number[], baseWeekMonday: Dayjs): Dayjs {
  if (!selectedDays || selectedDays.length === 0) return baseWeekMonday;
  let earliest: Dayjs | null = null;
  const monday = baseWeekMonday.startOf('day');

  selectedDays.forEach((dayVal) => {
    const diffDays = dayVal === 0 ? 6 : dayVal - 1;
    const slotDate = monday.add(diffDays, 'day');
    if (!earliest || slotDate.isBefore(earliest, 'day')) {
      earliest = slotDate;
    }
  });

  return earliest || monday;
}
