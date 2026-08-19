import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { TeacherClassTone } from '@/features/classes/types/class.types';
import type { ScheduleSessionDto } from '../types/schedule.types';

interface WeekDayInfo {
  date: Date;
  dayName: string; // "Thứ 2", "Thứ 3", ..., "Chủ nhật"
  dayNumber: number; // 10, 11, ...
  isToday: boolean;
  dateIso: string; // YYYY-MM-DD
}

interface ScheduleGridProps {
  currentWeekDays: WeekDayInfo[];
  sessions: ScheduleSessionDto[];
  selectedClassId?: string;
  onSelectSession: (sessionId: string) => void;
  isLoading?: boolean;
  isTeacher?: boolean;
  isCreateMode?: boolean;
  onGridCellClick?: (dateIso: string, hour: number) => void;
}

const ROW_HEIGHT = 54; // Gọn hơn để lịch chính hiển thị được nhiều giờ trong một màn hình
const MIN_VISIBLE_HOURS = 10;
const defaultTones: TeacherClassTone[] = ['violet', 'amber', 'blue', 'rose'];

function getClassTone(classId: string, index: number): TeacherClassTone {
  return defaultTones[index % defaultTones.length];
}

function parseHourMinute(dateIsoString: string): { hour: number; minute: number; totalMinutes: number } {
  if (!dateIsoString) return { hour: 0, minute: 0, totalMinutes: 0 };
  const d = new Date(dateIsoString);
  if (Number.isNaN(d.getTime())) return { hour: 0, minute: 0, totalMinutes: 0 };
  const hour = d.getHours();
  const minute = d.getMinutes();
  return { hour, minute, totalMinutes: hour * 60 + minute };
}

function getSessionTimeRange(session: ScheduleSessionDto) {
  const displayedTimes = session.timeDisplay?.match(/(\d{1,2}):(\d{2})\s*[-–—]\s*(\d{1,2}):(\d{2})/);

  if (displayedTimes) {
    const startHour = Number(displayedTimes[1]);
    const startMinute = Number(displayedTimes[2]);
    const endHour = Number(displayedTimes[3]);
    const endMinute = Number(displayedTimes[4]);

    return {
      start: { hour: startHour, minute: startMinute, totalMinutes: startHour * 60 + startMinute },
      end: { hour: endHour, minute: endMinute, totalMinutes: endHour * 60 + endMinute },
    };
  }

  return {
    start: parseHourMinute(session.startDateTime),
    end: parseHourMinute(session.endDateTime),
  };
}

export function ScheduleGrid({
  currentWeekDays,
  sessions,
  selectedClassId,
  onSelectSession,
  isLoading = false,
  isTeacher = true,
  isCreateMode = false,
  onGridCellClick,
}: ScheduleGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  // 1. Dynamic Timeline Bounds Calculation (minTime & maxTime)
  const { startHour, endHour, hoursList } = useMemo(() => {
    if (!sessions || sessions.length === 0) {
      const list: number[] = [];
      for (let h = 7; h <= 22; h += 1) list.push(h);
      return { startHour: 7, endHour: 22, hoursList: list };
    }

    let minMinutes = 24 * 60;
    let maxMinutes = 0;

    sessions.forEach((s) => {
      const { start, end } = getSessionTimeRange(s);
      if (start.totalMinutes < minMinutes) minMinutes = start.totalMinutes;
      if (end.totalMinutes > maxMinutes) maxMinutes = end.totalMinutes;
    });

    // Trục giờ ôm sát toàn bộ lịch đang hiển thị:
    // 06:30 -> bắt đầu 06:00, 22:30 -> kết thúc 23:00.
    let sHour = Math.max(0, Math.floor(minMinutes / 60));
    let eHour = Math.min(24, Math.ceil(maxMinutes / 60));

    if (eHour <= sHour) eHour = Math.min(24, sHour + 2);

    if (eHour - sHour < MIN_VISIBLE_HOURS) {
      eHour = Math.min(24, sHour + MIN_VISIBLE_HOURS);
      sHour = Math.max(0, eHour - MIN_VISIBLE_HOURS);
    }

    const list: number[] = [];
    for (let h = sHour; h <= eHour; h += 1) list.push(h);

    return { startHour: sHour, endHour: eHour, hoursList: list };
  }, [sessions]);

  const totalGridHours = Math.max(1, endHour - startHour);
  const gridBodyHeight = totalGridHours * ROW_HEIGHT;
  const gridStartMinutes = startHour * 60;

  // Initial current time calculation
  const initialCurrentMinutes = useMemo(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }, []);

  // Draggable / Movable Time Line State
  const [indicatorMinutes, setIndicatorMinutes] = useState<number>(initialCurrentMinutes);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const indicatorTopPx = useMemo(() => {
    const minutesFromStart = indicatorMinutes - gridStartMinutes;
    return (minutesFromStart / 60) * ROW_HEIGHT;
  }, [indicatorMinutes, gridStartMinutes]);

  const indicatorTimeText = useMemo(() => {
    const h = Math.floor(indicatorMinutes / 60) % 24;
    const m = Math.floor(indicatorMinutes % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }, [indicatorMinutes]);

  // Update minutes from mouse Y position
  const handlePointerY = useCallback((clientY: number) => {
    if (!bodyRef.current) return;
    const rect = bodyRef.current.getBoundingClientRect();
    const relativeY = Math.max(0, Math.min(rect.height, clientY - rect.top));
    const hoursFromStart = relativeY / ROW_HEIGHT;
    const newTotalMinutes = Math.round(gridStartMinutes + hoursFromStart * 60);
    const clamped = Math.max(0, Math.min(24 * 60, newTotalMinutes));
    setIndicatorMinutes(clamped);
  }, [gridStartMinutes]);

  const handleMouseDownLine = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDragging(true);
  };

  useEffect(() => {
    if (!isDragging) return undefined;

    const handleMouseMove = (e: MouseEvent) => {
      handlePointerY(e.clientY);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handlePointerY]);

  // Map sessions to week days
  const sessionsByDayIso = useMemo(() => {
    const map: Record<string, ScheduleSessionDto[]> = {};
    currentWeekDays.forEach((d) => {
      map[d.dateIso] = [];
    });

    sessions.forEach((session) => {
      const sessionDate = new Date(session.startDateTime);
      if (!Number.isNaN(sessionDate.getTime())) {
        const year = sessionDate.getFullYear();
        const month = String(sessionDate.getMonth() + 1).padStart(2, '0');
        const day = String(sessionDate.getDate()).padStart(2, '0');
        const isoKey = `${year}-${month}-${day}`;

        if (map[isoKey]) {
          map[isoKey].push(session);
        }
      }
    });

    return map;
  }, [currentWeekDays, sessions]);

  // Unique class tone mapping
  const classToneMap = useMemo(() => {
    const map: Record<string, TeacherClassTone> = {};
    let count = 0;
    sessions.forEach((s) => {
      if (!map[s.classId]) {
        map[s.classId] = s.tone || getClassTone(s.classId, count);
        count += 1;
      }
    });
    return map;
  }, [sessions]);

  if (isLoading) {
    return (
      <div className="teacher-schedule-grid-state">
        Đang tải lịch học...
      </div>
    );
  }

  return (
    <div className={`teacher-schedule-grid-container${isCreateMode ? ' is-create-mode' : ''}`} ref={containerRef}>
      <div className="teacher-schedule-grid">
        {/* Top-Left Header Cell */}
        <div className="teacher-schedule-grid__corner">
          {isCreateMode && <span className="teacher-schedule-grid__gmt">GMT+7</span>}
        </div>

        {/* Days Column Headers */}
        <div className="teacher-schedule-grid__day-headers">
          {currentWeekDays.map((day) => {
            const dateStr = `${String(day.dayNumber).padStart(2, '0')}/${String(day.date.getMonth() + 1).padStart(2, '0')}`;
            return (
              <div
                key={day.dateIso}
                className={`teacher-schedule-grid__day-header${day.isToday ? ' is-today' : ''}`}
              >
                <span className="teacher-schedule-grid__day-name">{day.dayName}</span>
                <strong className="teacher-schedule-grid__day-num">{dateStr}</strong>
              </div>
            );
          })}
        </div>

        {/* Left Time Axis Column */}
        <div
          className="teacher-schedule-grid__time-axis"
          style={{ height: `${gridBodyHeight}px` }}
          onClick={(e) => handlePointerY(e.clientY)}
        >
          {/* Absolutely Positioned Time Labels aligned with grid lines */}
          {hoursList.map((hour) => {
            const topPx = (hour - startHour) * ROW_HEIGHT;
            return (
              <div
                key={hour}
                className="teacher-schedule-grid__time-label"
                style={{ top: `${topPx}px` }}
              >
                <span>{`${String(hour).padStart(2, '0')}:00`}</span>
              </div>
            );
          })}

          {/* Draggable Current Time Badge Pill on Time Axis */}
          <div
            className={`teacher-schedule-grid__current-badge${isDragging ? ' is-dragging' : ''}`}
            style={{ top: `${indicatorTopPx}px` }}
            onMouseDown={handleMouseDownLine}
            title="Kéo rê hoặc nhấp chuột để di chuyển mốc giờ"
          >
            <span>{indicatorTimeText}</span>
            <span className="teacher-schedule-grid__current-badge-dot" aria-hidden="true" />
          </div>
        </div>

        {/* Grid Cells Body */}
        <div
          className="teacher-schedule-grid__body"
          ref={bodyRef}
          style={{ height: `${gridBodyHeight}px` }}
          onClick={(e) => {
            if (!isDragging) handlePointerY(e.clientY);
          }}
        >
          {/* Background Horizontal Grid Lines (totalGridHours rows) */}
          <div className="teacher-schedule-grid__lines">
            {hoursList.slice(0, -1).map((hour, idx) => (
              <div
                key={hour}
                className={`teacher-schedule-grid__row-line${idx === hoursList.length - 2 ? ' is-last' : ''}`}
                style={{ height: `${ROW_HEIGHT}px` }}
              />
            ))}
          </div>

          {/* Draggable Full-Width Horizontal Current Time Indicator Line */}
          <div
            className={`teacher-schedule-grid__full-current-line${isDragging ? ' is-dragging' : ''}`}
            style={{ top: `${indicatorTopPx}px` }}
            onMouseDown={handleMouseDownLine}
          />

          {/* Vertical Day Columns */}
          <div className="teacher-schedule-grid__columns">
            {currentWeekDays.map((day) => {
              const daySessions = sessionsByDayIso[day.dateIso] || [];

              return (
                <div
                  key={day.dateIso}
                  className={`teacher-schedule-grid__col${day.isToday ? ' is-today' : ''}`}
                >
                  {/* Plus icons inside cells when in Create Mode */}
                  {isCreateMode && isTeacher && (
                    <div className="teacher-schedule-grid__plus-slots">
                      {hoursList.slice(0, -1).map((hour) => (
                        <button
                          key={hour}
                          type="button"
                          className="teacher-schedule-grid__plus-btn"
                          style={{ height: `${ROW_HEIGHT}px` }}
                          onClick={(e) => {
                            e.stopPropagation();
                            onGridCellClick?.(day.dateIso, hour);
                          }}
                          aria-label={`Thêm lịch ngày ${day.dayName} lúc ${hour}:00`}
                        >
                          +
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Render Session Event Cards */}
                  {daySessions.map((session) => {
                    const { start, end } = getSessionTimeRange(session);
                    const durationMinutes = Math.max(30, end.totalMinutes - start.totalMinutes);

                    const startMinutesFromGridStart = start.totalMinutes - gridStartMinutes;
                    const topPx = (startMinutesFromGridStart / 60) * ROW_HEIGHT;
                    const heightPx = (durationMinutes / 60) * ROW_HEIGHT;

                    // Highlighting vs Dimming logic
                    const isFocus = selectedClassId
                      ? session.classId === selectedClassId
                      : session.isFocused ?? true;

                    const isMuted = selectedClassId
                      ? session.classId !== selectedClassId
                      : session.isMuted ?? false;

                    const tone = session.tone || classToneMap[session.classId] || 'violet';

                    return (
                      <button
                        key={session.sessionId}
                        type="button"
                        className={`teacher-schedule-card teacher-schedule-card--${tone}${
                          isFocus ? ' is-focused' : ''
                        }${isMuted ? ' is-muted' : ''}`}
                        style={{
                          top: `${topPx}px`,
                          height: `${heightPx - 4}px`,
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectSession(session.sessionId);
                        }}
                        title={`${session.className} (${session.timeDisplay || ''})`}
                      >
                        <div className="teacher-schedule-card__content">
                          <strong className="teacher-schedule-card__title">
                            {session.className}
                          </strong>
                          <span className="teacher-schedule-card__time">
                            {session.timeDisplay ||
                              `${String(start.hour).padStart(2, '0')}:${String(start.minute).padStart(2, '0')} - ${String(end.hour).padStart(2, '0')}:${String(end.minute).padStart(2, '0')}`}
                          </span>
                          <span className="teacher-schedule-card__location">
                            {session.locationDisplay ||
                              (session.isOnline ? '• Online' : session.location || 'Phòng học')}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export const TeacherScheduleGrid = ScheduleGrid;
