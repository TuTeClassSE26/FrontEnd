import type { ScheduleSessionDto } from '../types/schedule.types';
import {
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
    return getScheduleLocalDateIso(s.startDateTime) === dateIso;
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

export interface SessionLayoutInfo {
  widthPercent: number;
  leftPercent: number;
}

export function calculateOverlapLayout(
  sessions: ScheduleSessionDto[]
): Map<string, SessionLayoutInfo> {
  const layoutMap = new Map<string, SessionLayoutInfo>();
  if (!sessions || sessions.length === 0) return layoutMap;

  const sorted = [...sessions].sort((a, b) => {
    const aStart = parseUtcToScheduleDayjs(a.startDateTime).valueOf();
    const bStart = parseUtcToScheduleDayjs(b.startDateTime).valueOf();
    return aStart - bStart;
  });

  const clusters: ScheduleSessionDto[][] = [];
  sorted.forEach((session) => {
    const sStart = parseUtcToScheduleDayjs(session.startDateTime).valueOf();
    const sEnd = parseUtcToScheduleDayjs(session.endDateTime).valueOf();

    let added = false;
    for (const cluster of clusters) {
      const overlaps = cluster.some((cSession) => {
        const cStart = parseUtcToScheduleDayjs(cSession.startDateTime).valueOf();
        const cEnd = parseUtcToScheduleDayjs(cSession.endDateTime).valueOf();
        return sStart < cEnd && sEnd > cStart;
      });

      if (overlaps) {
        cluster.push(session);
        added = true;
        break;
      }
    }

    if (!added) {
      clusters.push([session]);
    }
  });

  clusters.forEach((cluster) => {
    if (cluster.length === 1) {
      layoutMap.set(cluster[0].sessionId, { widthPercent: 100, leftPercent: 0 });
      return;
    }

    const columns: ScheduleSessionDto[][] = [];
    cluster.forEach((session) => {
      const sStart = parseUtcToScheduleDayjs(session.startDateTime).valueOf();
      const sEnd = parseUtcToScheduleDayjs(session.endDateTime).valueOf();

      let colIndex = 0;
      while (true) {
        if (!columns[colIndex]) {
          columns[colIndex] = [];
        }
        const col = columns[colIndex];
        const hasConflict = col.some((cSession) => {
          const cStart = parseUtcToScheduleDayjs(cSession.startDateTime).valueOf();
          const cEnd = parseUtcToScheduleDayjs(cSession.endDateTime).valueOf();
          return sStart < cEnd && sEnd > cStart;
        });

        if (!hasConflict) {
          col.push(session);
          break;
        }
        colIndex++;
      }
    });

    const totalCols = columns.length;
    const colWidth = 100 / totalCols;
    columns.forEach((col, cIdx) => {
      col.forEach((session) => {
        layoutMap.set(session.sessionId, {
          widthPercent: Math.max(30, colWidth - 2),
          leftPercent: cIdx * colWidth,
        });
      });
    });
  });

  return layoutMap;
}
