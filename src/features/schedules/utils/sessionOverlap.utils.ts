import type { ScheduleSessionDto } from '../types/schedule.types';
import {
  formatScheduleLocalTimeRange,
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

export interface AdjustedSlotTimeResult {
  adjustedStartMins: number;
  adjustedStartHour: number;
  adjustedStartMin: number;
  hasOverlap: boolean;
  overlappingSessionStr?: string;
  adjustedStartStr?: string;
}

export function calculateAdjustedSlotTime(
  allSessions: ScheduleSessionDto[],
  dateIso: string,
  clickedHour: number
): AdjustedSlotTimeResult {
  let finalStartMins = clickedHour * 60;

  const sameDaySessions = allSessions.filter((s) => {
    return parseUtcToScheduleDayjs(s.startDateTime).format('YYYY-MM-DD') === dateIso;
  });

  const overlappingSession = sameDaySessions.find((s) => {
    const sStart = parseUtcToScheduleDayjs(s.startDateTime);
    const sEnd = parseUtcToScheduleDayjs(s.endDateTime);
    const startMins = sStart.hour() * 60 + sStart.minute();
    const endMins = sEnd.hour() * 60 + sEnd.minute();
    return finalStartMins >= startMins && finalStartMins < endMins;
  });

  let hasOverlap = false;
  let overlappingSessionStr = '';
  let adjustedStartStr = '';

  if (overlappingSession) {
    hasOverlap = true;
    const sStart = parseUtcToScheduleDayjs(overlappingSession.startDateTime);
    const sEnd = parseUtcToScheduleDayjs(overlappingSession.endDateTime);
    finalStartMins = sEnd.hour() * 60 + sEnd.minute();

    const sessionStartStr = `${String(sStart.hour()).padStart(2, '0')}:${String(sStart.minute()).padStart(2, '0')}`;
    const sessionEndStr = `${String(sEnd.hour()).padStart(2, '0')}:${String(sEnd.minute()).padStart(2, '0')}`;
    overlappingSessionStr = `${sessionStartStr} - ${sessionEndStr}`;

    const adjHour = Math.floor(finalStartMins / 60) % 24;
    const adjMin = finalStartMins % 60;
    adjustedStartStr = `${String(adjHour).padStart(2, '0')}:${String(adjMin).padStart(2, '0')}`;
  }

  const adjustedStartHour = Math.floor(finalStartMins / 60) % 24;
  const adjustedStartMin = finalStartMins % 60;

  return {
    adjustedStartMins: finalStartMins,
    adjustedStartHour,
    adjustedStartMin,
    hasOverlap,
    overlappingSessionStr,
    adjustedStartStr,
  };
}
