import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dayjs from 'dayjs';
import type { ClassSwitcherTone } from '@/shared/components/ClassSwitcher/ClassSwitcher';
import { SessionActionMenu } from './SessionActionMenu';
import type { ScheduleSessionDto } from '../../types/schedule.types';
import type { CalendarPreviewSlot } from '../../types/scheduleEdit.types';
import {
  formatScheduleLocalTimeRange,
  getScheduleLocalDateIso,
  getScheduleLocalTimeRange,
} from '../../utils/scheduleDateTime.utils';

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
  draftSessions?: ScheduleSessionDto[];
  selectedClassId?: string;
  onSelectSession: (sessionId: string) => void;
  isLoading?: boolean;
  isTeacher?: boolean;
  isCreateMode?: boolean;
  isMoveMode?: boolean;
  movingSessionId?: string | null;
  movingPatternId?: string | null;
  moveEffectiveFrom?: string | null;
  moveScope?: 'single' | 'pattern' | null;
  movePreviews?: CalendarPreviewSlot[];
  onEditSession?: (sessionId: string, patternId?: string | null) => void;
  onDeleteSession?: (sessionId: string) => void;
  onMarkSessionCancelled?: (sessionId: string) => void;
  onRestoreSession?: (sessionId: string) => void;
  onGridCellClick?: (dateIso: string, hour: number) => void;
  onMoveSlotClick?: (dateIso: string, hour: number) => void;
}

const ROW_HEIGHT = 44; // Vừa vặn để lịch chính hiển thị được 14-15 giờ trên cùng một màn hình
const MIN_VISIBLE_HOURS = 14;
const GRID_TOP_OFFSET = 18; // Offset để mốc giờ đầu tiên không bị che bởi sticky header
const defaultTones: ClassSwitcherTone[] = ['violet', 'amber', 'blue', 'rose'];

function getClassTone(classId: string, index: number): ClassSwitcherTone {
  return defaultTones[index % defaultTones.length];
}

function getSessionTimeRange(session: ScheduleSessionDto) {
  return getScheduleLocalTimeRange(session.startDateTime, session.endDateTime);
}

export function ScheduleGrid({
  currentWeekDays,
  sessions,
  draftSessions = [],
  selectedClassId,
  onSelectSession,
  isLoading = false,
  isTeacher = true,
  isCreateMode = false,
  isMoveMode = false,
  movingSessionId,
  movingPatternId,
  moveEffectiveFrom,
  moveScope,
  movePreviews = [],
  onEditSession,
  onDeleteSession,
  onMarkSessionCancelled,
  onRestoreSession,
  onGridCellClick,
  onMoveSlotClick,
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

    let sHour = Math.max(0, Math.floor(minMinutes / 60));
    let eHour = Math.min(24, Math.ceil(maxMinutes / 60));

    // Mặc định mở rộng khung giờ hiển thị tối thiểu từ 07:00 đến 21:00/22:00
    sHour = Math.min(sHour, 7);
    eHour = Math.max(eHour, 21);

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
    return (minutesFromStart / 60) * ROW_HEIGHT + GRID_TOP_OFFSET;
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
    const relativeY = Math.max(0, Math.min(rect.height - GRID_TOP_OFFSET, clientY - rect.top - GRID_TOP_OFFSET));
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
      const isoKey = getScheduleLocalDateIso(session.startDateTime);
      if (isoKey && map[isoKey]) {
        map[isoKey].push(session);
      }
    });

    return map;
  }, [currentWeekDays, sessions]);

  const draftSessionsByDayIso = useMemo(() => {
    const map: Record<string, ScheduleSessionDto[]> = {};
    currentWeekDays.forEach((d) => {
      map[d.dateIso] = [];
    });

    draftSessions.forEach((session) => {
      const isoKey = getScheduleLocalDateIso(session.startDateTime);
      if (isoKey && map[isoKey]) {
        map[isoKey].push(session);
      }
    });

    return map;
  }, [currentWeekDays, draftSessions]);

  // Unique class tone mapping
  const classToneMap = useMemo(() => {
    const map: Record<string, ClassSwitcherTone> = {};
    let count = 0;
    sessions.forEach((s) => {
      if (!map[s.classId]) {
        map[s.classId] = s.tone || getClassTone(s.classId, count);
        count += 1;
      }
    });
    return map;
  }, [sessions]);
  const moveEffectiveDateIso = moveEffectiveFrom ? getScheduleLocalDateIso(moveEffectiveFrom) : null;

  if (isLoading) {
    return (
      <div className="teacher-schedule-grid-state">
        Đang tải lịch học...
      </div>
    );
  }

  return (
    <div className={`teacher-schedule-grid-container${isCreateMode ? ' is-create-mode' : ''}${isMoveMode ? ' is-move-mode' : ''}`} ref={containerRef}>
      <div className="teacher-schedule-grid">
        {/* Top-Left Header Cell */}
        <div className="teacher-schedule-grid__corner">
          {(isCreateMode || isMoveMode) && <span className="teacher-schedule-grid__gmt">GMT+7</span>}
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
          style={{ height: `${gridBodyHeight + GRID_TOP_OFFSET + 24}px` }}
          onClick={(e) => handlePointerY(e.clientY)}
        >
          {/* Absolutely Positioned Time Labels aligned with grid lines */}
          {hoursList.map((hour) => {
            const topPx = (hour - startHour) * ROW_HEIGHT + GRID_TOP_OFFSET;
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
          style={{ height: `${gridBodyHeight + GRID_TOP_OFFSET + 24}px` }}
          onClick={(e) => {
            if (!isDragging) handlePointerY(e.clientY);
          }}
        >
          {/* Background Horizontal Grid Lines (totalGridHours rows) */}
          <div className="teacher-schedule-grid__lines" style={{ paddingTop: `${GRID_TOP_OFFSET}px` }}>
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
              const dayDraftSessions = draftSessionsByDayIso[day.dateIso] || [];

              const todayIso = dayjs().format('YYYY-MM-DD');
              const isPastDay = day.dateIso < todayIso;

              return (
                <div
                  key={day.dateIso}
                  className={`teacher-schedule-grid__col${day.isToday ? ' is-today' : ''}${
                    isPastDay ? ' is-past' : ''
                  }`}
                >
                  {/* Plus icons inside cells when in Create Mode */}
                  {(isCreateMode || isMoveMode) && isTeacher && (
                    <div className="teacher-schedule-grid__plus-slots" style={{ paddingTop: `${GRID_TOP_OFFSET}px` }}>
                      {hoursList.slice(0, -1).map((hour) => {
                        const slotDateTime = dayjs(`${day.dateIso} ${String(hour).padStart(2, '0')}:00`, 'YYYY-MM-DD HH:mm');
                        const isPastSlot = isPastDay || (day.dateIso === todayIso && slotDateTime.isBefore(dayjs(), 'minute'));

                        return (
                          <button
                            key={hour}
                            type="button"
                            className={`teacher-schedule-grid__plus-btn${isMoveMode ? ' is-move-slot' : ''}${isPastSlot ? ' is-past' : ''}`}
                            style={{ height: `${ROW_HEIGHT}px` }}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isPastSlot) return;
                              if (isMoveMode) onMoveSlotClick?.(day.dateIso, hour);
                              else onGridCellClick?.(day.dateIso, hour);
                            }}
                            disabled={isPastSlot}
                            aria-label={`${isMoveMode ? 'Dời lịch đến' : 'Thêm lịch ngày'} ${day.dayName} lúc ${hour}:00`}
                          >
                            {isMoveMode ? '•' : '+'}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Render Session Event Cards */}
                  {daySessions.map((session) => {
                    const { start, end } = getSessionTimeRange(session);
                    const durationMinutes = Math.max(30, end.totalMinutes - start.totalMinutes);

                    const startMinutesFromGridStart = start.totalMinutes - gridStartMinutes;
                    const topPx = (startMinutesFromGridStart / 60) * ROW_HEIGHT + GRID_TOP_OFFSET;
                    const heightPx = (durationMinutes / 60) * ROW_HEIGHT;

                    // Highlighting vs Dimming logic
                    const isFocus = selectedClassId
                      ? session.classId === selectedClassId
                      : session.isFocused ?? true;

                    const isMuted = selectedClassId
                      ? session.classId !== selectedClassId
                      : session.isMuted ?? false;

                    const tone = session.tone || classToneMap[session.classId] || 'violet';

                    const isCompleted = session.status === 'Completed';
                    const isCancelled = session.status === 'Cancelled';
                    const isMovingPatternSource = moveScope === 'pattern'
                      && Boolean(movingPatternId)
                      && session.patternId === movingPatternId
                      && !isCompleted
                      && !isCancelled
                      && (!moveEffectiveDateIso || (getScheduleLocalDateIso(session.startDateTime) ?? '') >= moveEffectiveDateIso);
                    const isMovingSingleSource = moveScope === 'single' && movingSessionId === session.sessionId;

                    const timeRangeText = formatScheduleLocalTimeRange(session.startDateTime, session.endDateTime);
                    const locationText =
                      session.locationDisplay ||
                      (session.isOnline ? 'Online' : session.location || 'Phòng học');

                    const isCompact = heightPx < 76;
                    const isExtraCompact = heightPx <= 48;

                    return (
                      <div
                        key={session.sessionId}
                        role="button"
                        tabIndex={0}
                        className={`teacher-schedule-card teacher-schedule-card--${tone}${
                          isFocus ? ' is-focused' : ''
                        }${isMuted ? ' is-muted' : ''}${isCompleted ? ' is-completed' : ''}${isCancelled ? ' is-cancelled' : ''}${
                          isCompact ? ' is-compact' : ''
                        }${isExtraCompact ? ' is-extra-compact' : ''}${isMovingSingleSource || isMovingPatternSource ? ' is-moving-source' : ''}`}
                        style={{
                          top: `${topPx}px`,
                          height: `${heightPx - 4}px`,
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectSession(session.sessionId);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.stopPropagation();
                            onSelectSession(session.sessionId);
                          }
                        }}
                      >
                        {isTeacher && (isCompleted ? false : isCancelled ? Boolean(onRestoreSession) : true) && (
                          <div className="teacher-schedule-card__menu">
                            <SessionActionMenu
                              onEdit={!isCancelled ? () =>
                                onEditSession?.(session.sessionId, session.patternId ?? null)
                              : undefined}
                              onMarkCancelled={!isCancelled
                                ? () => onMarkSessionCancelled?.(session.sessionId)
                                : undefined}
                              onRestore={isCancelled
                                ? () => onRestoreSession?.(session.sessionId)
                                : undefined}
                              onDelete={!isCancelled
                                ? () => onDeleteSession?.(session.sessionId)
                                : undefined}
                            />
                          </div>
                        )}
                        {isCompleted && (
                          <div className="teacher-schedule-card__completed-circle" title="Buổi học đã hoàn thành">
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          </div>
                        )}
                        {isCancelled && (
                          <div className="teacher-schedule-card__cancelled-circle" title="Buổi học nghỉ">
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                            >
                              <path d="M6 6l12 12M18 6 6 18" />
                            </svg>
                          </div>
                        )}
                        <div className="teacher-schedule-card__content">
                          <strong className="teacher-schedule-card__title">
                            {session.className}
                          </strong>
                          <span className="teacher-schedule-card__time">
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="teacher-schedule-card__icon"
                            >
                              <circle cx="12" cy="12" r="10" />
                              <polyline points="12 6 12 12 16 14" />
                            </svg>
                            {timeRangeText}
                          </span>
                          <span className="teacher-schedule-card__location">
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="teacher-schedule-card__icon"
                            >
                              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                              <circle cx="12" cy="10" r="3" />
                            </svg>
                            <span className="teacher-schedule-card__location-text">
                              {locationText}
                            </span>
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {isMoveMode && movePreviews.filter((preview) => preview.dateIso === day.dateIso).map((preview) => {
                    const topPx = ((preview.startMinutes - gridStartMinutes) / 60) * ROW_HEIGHT + GRID_TOP_OFFSET;
                    const heightPx = ((preview.endMinutes - preview.startMinutes) / 60) * ROW_HEIGHT;
                    const timeText = `${String(Math.floor(preview.startMinutes / 60)).padStart(2, '0')}:${String(preview.startMinutes % 60).padStart(2, '0')}–${String(Math.floor(preview.endMinutes / 60)).padStart(2, '0')}:${String(preview.endMinutes % 60).padStart(2, '0')}`;
                    return (
                      <div
                        key={`move-preview-${preview.dateIso}-${preview.startMinutes}`}
                        className="teacher-schedule-card teacher-schedule-card--draft teacher-schedule-card--move-preview"
                        style={{ top: `${topPx}px`, height: `${heightPx - 4}px` }}
                        aria-label="Vị trí dời lịch dự kiến"
                      >
                        <div className="teacher-schedule-card__content">
                          <strong className="teacher-schedule-card__title">Vị trí mới</strong>
                          <span className="teacher-schedule-card__time">{timeText}</span>
                        </div>
                      </div>
                    );
                  })}

                  {/* Render Draft Ghost Cards (Dashed Border) */}
                  {dayDraftSessions.map((draft) => {
                    const { start, end } = getSessionTimeRange(draft);
                    const durationMinutes = Math.max(30, end.totalMinutes - start.totalMinutes);

                    const startMinutesFromGridStart = start.totalMinutes - gridStartMinutes;
                    const topPx = (startMinutesFromGridStart / 60) * ROW_HEIGHT + GRID_TOP_OFFSET;
                    const heightPx = (durationMinutes / 60) * ROW_HEIGHT;

                    const timeRangeText = formatScheduleLocalTimeRange(draft.startDateTime, draft.endDateTime);
                    const isCompact = heightPx < 76;
                    const isExtraCompact = heightPx <= 48;

                    return (
                      <div
                        key={draft.sessionId}
                        className={`teacher-schedule-card teacher-schedule-card--draft${
                          isCompact ? ' is-compact' : ''
                        }${isExtraCompact ? ' is-extra-compact' : ''}`}
                        style={{
                          top: `${topPx}px`,
                          height: `${heightPx - 4}px`,
                        }}
                        title="Buổi học nháp - Đang khởi tạo"
                      >
                        <div className="teacher-schedule-card__content">
                          <strong className="teacher-schedule-card__title">
                            ✨ {draft.className}
                          </strong>
                          <span className="teacher-schedule-card__time">
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="teacher-schedule-card__icon"
                            >
                              <circle cx="12" cy="12" r="10" />
                              <polyline points="12 6 12 12 16 14" />
                            </svg>
                            {timeRangeText}
                          </span>
                          <span className="teacher-schedule-card__location">
                            <span className="teacher-schedule-card__location-text">
                              Lịch nháp (Dự thảo)
                            </span>
                          </span>
                        </div>
                      </div>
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
