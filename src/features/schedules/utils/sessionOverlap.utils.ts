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
