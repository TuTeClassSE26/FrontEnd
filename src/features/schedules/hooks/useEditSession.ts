import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useConvertToRecurringMutation,
  usePatternUpdatePreview,
  useScheduleCalendar,
  useSchedulePattern,
  useUpdatePatternMutation,
  useUpdateSessionMutation,
} from './useSchedules';
import type {
  ConvertToRecurringPayload,
  ConvertToRecurringResultDto,
  PatternPreviewSlotDto,
  PatternRepeatType,
  ScheduleDayOfWeekValue,
  ScheduleSessionDetailDto,
  UpdatePatternPayload,
  UpdatePatternResultDto,
  UpdateSessionPayload,
} from '../types/schedule.types';
import type { CalendarEditPreview } from '../types/scheduleEdit.types';
import {
  buildPreviewSlots,
  getAffectedOccurrenceDates,
  getOccurrenceDates,
  getOccurrenceDatesForDays,
  getPreviewConflicts,
  parseScheduleDateOnly,
} from '../utils/scheduleEditPreview.utils';
import {
  combineScheduleLocalDateTimeToUtcIso,
  parseUtcToScheduleDayjs,
} from '../utils/scheduleDateTime.utils';
import {
  canFitScheduleToday,
  combineScheduleDateAndTime,
  getNextFutureScheduleSlot,
  isFutureScheduleStart,
} from '../utils/scheduleFutureTime.utils';
import {
  firstVenueError,
  venueErrors,
  venuePayload,
  venueValueOf,
  type SessionVenueValue,
} from '../utils/sessionVenue.utils';
import {
  getScheduleEditApiErrorMessage,
  PAST_SCHEDULE_ERROR,
} from '../utils/scheduleError.utils';

function toCalendarPreviewSlot(slot: PatternPreviewSlotDto) {
  const start = parseUtcToScheduleDayjs(slot.startDateTime);
  const end = parseUtcToScheduleDayjs(slot.endDateTime);
  return {
    dateIso: start.format('YYYY-MM-DD'),
    startMinutes: start.hour() * 60 + start.minute(),
    endMinutes: end.hour() * 60 + end.minute(),
  };
}

function buildAffectedSummary(
  patternId: string | null,
  preview: { slots: unknown[]; createdCount: number; deletedCount: number } | undefined,
  fallbackCount: number,
) {
  if (!patternId) return `Dự kiến ảnh hưởng ${fallbackCount} buổi`;
  if (!preview) return 'Đang tính các buổi bị ảnh hưởng';
  const details = [
    preview.createdCount > 0 ? `thêm ${preview.createdCount} buổi` : null,
    preview.deletedCount > 0 ? `xóa ${preview.deletedCount} buổi` : null,
  ].filter(Boolean);
  const total = preview.slots.length + preview.deletedCount;
  return `Dự kiến ảnh hưởng ${total} buổi${details.length ? ` (${details.join(', ')})` : ''}`;
}

const weekdayNumberByName: Record<string, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

function replaceWeekdaySlot(current: number[], slot: number, weekday: number): number[] {
  const next = current.filter((day) => day !== slot);
  if (!next.includes(weekday)) next.push(weekday);
  return next.length > 0 ? next : [weekday];
}

function toWeekdayNumbers(days: ScheduleDayOfWeekValue[]): number[] {
  return days.flatMap((day) => {
    if (typeof day === 'number' && day >= 0 && day <= 6) return [day];
    if (typeof day === 'string' && weekdayNumberByName[day] !== undefined) {
      return [weekdayNumberByName[day]];
    }
    return [];
  });
}

export interface UseEditSessionOptions {
  open: boolean;
  session: ScheduleSessionDetailDto | null;
  calendarSlot?: { dateIso: string; startHour: number } | null;
  onSuccess: (
    savedDate: Dayjs,
    patternResult?: UpdatePatternResultDto | ConvertToRecurringResultDto,
  ) => void;
  onDirtyChange?: (isDirty: boolean) => void;
  onCalendarDraftChange?: (draft: CalendarEditPreview | null) => void;
  onCalendarSlotSelectionEnabledChange?: (enabled: boolean) => void;
}

export function useEditSession(options: UseEditSessionOptions) {
  const {
    open,
    session,
    calendarSlot,
    onSuccess,
    onDirtyChange,
    onCalendarDraftChange,
    onCalendarSlotSelectionEnabledChange,
  } = options;
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRecurring, setIsRecurring] = useState(false);
  const [date, setDate] = useState<Dayjs | null>(null);
  const [startTime, setStartTime] = useState<Dayjs | null>(null);
  const [endTime, setEndTime] = useState<Dayjs | null>(null);
  const [venue, setVenue] = useState<SessionVenueValue>(() => venueValueOf(null, null));
  // Field errors show only after a save attempt.
  const [showVenueErrors, setShowVenueErrors] = useState(false);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [seriesStartDate, setSeriesStartDate] = useState(dayjs());
  const [seriesStartTime, setSeriesStartTime] = useState(
    dayjs('19:00', 'HH:mm'),
  );
  const [seriesEndTime, setSeriesEndTime] = useState(dayjs('20:30', 'HH:mm'));
  const [repeatUntilType, setRepeatUntilType] =
    useState<
      Extract<
        PatternRepeatType,
        'Occurrences' | 'AfterOccurrences' | 'UntilDate'
      >
    >('Occurrences');
  const [occurrences, setOccurrences] = useState(4);
  const [seriesEndDate, setSeriesEndDate] = useState<Dayjs | null>(
    dayjs().add(1, 'month'),
  );
  const [hasCalendarDraft, setHasCalendarDraft] = useState(false);
  const originalFingerprintRef = useRef<string | null>(null);
  const seriesSlotDayRef = useRef<number | null>(null);
  const sessionId = session?.sessionId ?? '';
  const patternId = session?.patternId ?? null;
  const updateSessionMutation = useUpdateSessionMutation(sessionId);
  const updatePatternMutation = useUpdatePatternMutation(patternId ?? '');
  const convertToRecurringMutation = useConvertToRecurringMutation(sessionId);
  const isConvertingToRecurring = isRecurring && !patternId;
  const patternQuery = useSchedulePattern(
    patternId,
    open && Boolean(patternId),
  );
  const startDayjs = useMemo(
    () => parseUtcToScheduleDayjs(session?.startDateTime),
    [session?.startDateTime],
  );
  const endDayjs = useMemo(
    () => parseUtcToScheduleDayjs(session?.endDateTime),
    [session?.endDateTime],
  );
  const durationMinutes = useMemo(
    () =>
      session?.sessionDurationMinutes ??
      Math.max(15, endDayjs.diff(startDayjs, 'minute')),
    [endDayjs, session?.sessionDurationMinutes, startDayjs],
  );
  const currentSingleDuration = useMemo(() => {
    const formDuration =
      startTime && endTime ? endTime.diff(startTime, 'minute') : 0;
    const sessionDuration = endDayjs.diff(startDayjs, 'minute');
    return formDuration > 0
      ? formDuration
      : sessionDuration > 0
        ? sessionDuration
        : durationMinutes;
  }, [durationMinutes, endDayjs, endTime, startDayjs, startTime]);
  const nowSchedule = parseUtcToScheduleDayjs(new Date().toISOString());
  const occurrenceDates = useMemo(
    () =>
      isRecurring && selectedDays.length > 0
        ? getOccurrenceDatesForDays(
            seriesStartDate,
            selectedDays,
            repeatUntilType,
            occurrences,
            seriesEndDate,
          )
        : [],
    [
      isRecurring,
      occurrences,
      repeatUntilType,
      selectedDays,
      seriesEndDate,
      seriesStartDate,
    ],
  );
  // Sửa lịch lặp đã có: hỏi BE chạy thử để preview và số buổi khớp đúng kết quả khi lưu.
  const seriesPreviewPayload = useMemo<UpdatePatternPayload | null>(() => {
    if (
      !open ||
      !isRecurring ||
      !patternId ||
      !patternQuery.data ||
      selectedDays.length < 1 ||
      seriesEndTime.diff(seriesStartTime, 'minute') <= 0 ||
      (repeatUntilType !== 'UntilDate' &&
        (!occurrences || occurrences < 1 || occurrences > 50)) ||
      (repeatUntilType === 'UntilDate' && !seriesEndDate)
    ) {
      return null;
    }
    return {
      daysOfWeek: selectedDays.slice().sort((a, b) => a - b),
      startTime: seriesStartTime.format('HH:mm'),
      endTime: seriesEndTime.format('HH:mm'),
      repeatType: repeatUntilType,
      occurrences: repeatUntilType !== 'UntilDate' ? occurrences : null,
      endDate:
        repeatUntilType === 'UntilDate' && seriesEndDate
          ? seriesEndDate.format('YYYY-MM-DD')
          : null,
      ...venuePayload(venue),
      startDate: seriesStartDate.format('YYYY-MM-DD'),
      effectiveFrom: startDayjs.format('YYYY-MM-DD'),
    };
  }, [
    isRecurring,
    occurrences,
    open,
    patternId,
    patternQuery.data,
    repeatUntilType,
    selectedDays,
    seriesEndDate,
    seriesEndTime,
    seriesStartDate,
    seriesStartTime,
    startDayjs,
    venue,
  ]);
  const patternPreviewQuery = usePatternUpdatePreview(
    patternId,
    seriesPreviewPayload,
  );
  const patternPreview = seriesPreviewPayload
    ? patternPreviewQuery.data
    : undefined;
  const affectedDates = useMemo(() => {
    if (!isRecurring) return date ? [date.startOf('day')] : [];
    if (patternId) {
      return (patternPreview?.slots ?? []).map((slot) =>
        parseUtcToScheduleDayjs(slot.startDateTime).startOf('day'),
      );
    }
    const dates = getAffectedOccurrenceDates(occurrenceDates, startDayjs);
    // Khi chuyển thành lịch lặp, backend sinh tổng cộng `occurrences` buổi
    // (buổi gốc là một trong số đó), không phải `occurrences` buổi cho mỗi thứ.
    return !patternId && repeatUntilType !== 'UntilDate'
      ? dates.slice(0, Math.max(occurrences, 1))
      : dates;
  }, [date, isRecurring, occurrenceDates, occurrences, patternId, patternPreview, repeatUntilType, startDayjs]);
  // Buổi gốc không rơi vào thứ đã chọn thì sẽ được dời sang buổi lặp đầu tiên.
  const sourceMoveTargetOnConvert =
    isConvertingToRecurring &&
    startDayjs.isValid() &&
    affectedDates.length > 0 &&
    !affectedDates.some((item) => item.isSame(startDayjs, 'day'))
      ? affectedDates[0]
      : null;
  const previewFallbackDate = startDayjs.isValid()
    ? startDayjs.startOf('day')
    : dayjs().startOf('day');
  const previewStart = affectedDates[0] ?? previewFallbackDate;
  const previewEnd = affectedDates.at(-1) ?? previewStart;
  const previewQuery = useScheduleCalendar(
    previewStart.startOf('day').toISOString(),
    previewEnd.endOf('day').toISOString(),
    undefined,
    open && Boolean(session) && affectedDates.length > 0,
  );
  const previewConflicts = useMemo(
    () =>
      !previewQuery.data?.sessions ||
      !affectedDates.length ||
      !startTime ||
      !endTime
        ? []
        : getPreviewConflicts(
            previewQuery.data.sessions,
            affectedDates,
            isRecurring ? seriesStartTime : startTime,
            isRecurring ? seriesEndTime : endTime,
            {
              scope: isRecurring ? 'pattern' : 'single',
              sessionId,
              patternId,
              effectiveFrom: startDayjs,
            },
          ).filter(
            (candidate) =>
              !patternPreview?.affectedSessionIds.includes(candidate.sessionId),
          ),
    [
      affectedDates,
      endTime,
      isRecurring,
      patternId,
      patternPreview,
      previewQuery.data?.sessions,
      seriesEndTime,
      seriesStartTime,
      sessionId,
      startDayjs,
      startTime,
    ],
  );

  useEffect(() => {
    if (!open || !session) return;
    originalFingerprintRef.current = null;
    seriesSlotDayRef.current = startDayjs.day();
    onDirtyChange?.(false);
    setErrorMsg(null);
    setIsRecurring(false);
    setDate(startDayjs);
    setStartTime(startDayjs);
    setEndTime(endDayjs);
    setHasCalendarDraft(false);
    setVenue(venueValueOf(session.location, session.meetingLink));
    setShowVenueErrors(false);
    setSelectedDays([startDayjs.day()]);
    setSeriesStartDate(startDayjs.startOf('day'));
    setSeriesStartTime(startDayjs);
    setSeriesEndTime(endDayjs);
    setRepeatUntilType('Occurrences');
    setOccurrences(4);
    setSeriesEndDate(startDayjs.add(1, 'month'));
  }, [endDayjs, onDirtyChange, open, session, startDayjs]);
  useEffect(() => {
    if (!open || !calendarSlot) return;
    const nextDate = dayjs(calendarSlot.dateIso, 'YYYY-MM-DD', true);
    if (!nextDate.isValid()) return;
    const nextStart = nextDate.hour(calendarSlot.startHour).minute(0).second(0);
    const freshNow = parseUtcToScheduleDayjs(new Date().toISOString());
    if (!isFutureScheduleStart(nextDate, nextStart, freshNow)) {
      setErrorMsg(PAST_SCHEDULE_ERROR);
      return;
    }
    if (isRecurring) {
      const seriesDuration = Math.max(
        15,
        seriesEndTime.diff(seriesStartTime, 'minute'),
      );
      const sourceDay = seriesSlotDayRef.current ?? startDayjs.day();
      const targetDay = nextDate.day();
      if (patternId) {
        setSelectedDays((current) => {
          const patternDays = toWeekdayNumbers(
            patternQuery.data?.daysOfWeek ?? [],
          );
          const base =
            current.length > 0
              ? current
              : patternDays.length > 0
                ? patternDays
                : [sourceDay];
          return replaceWeekdaySlot(base, sourceDay, targetDay);
        });
        seriesSlotDayRef.current = targetDay;
      } else {
        setSelectedDays([targetDay]);
      }
      setSeriesStartTime(nextStart);
      setSeriesEndTime(nextStart.add(seriesDuration, 'minute'));
      setErrorMsg(null);
      return;
    }
    setDate(nextDate);
    setStartTime(nextStart);
    setEndTime(nextStart.add(currentSingleDuration, 'minute'));
    setHasCalendarDraft(true);
  }, [
    calendarSlot?.dateIso,
    calendarSlot?.startHour,
    currentSingleDuration,
    isRecurring,
    open,
    patternId,
    startDayjs,
  ]);
  useEffect(() => {
    onCalendarSlotSelectionEnabledChange?.(open && Boolean(session));
  }, [onCalendarSlotSelectionEnabledChange, open, session]);
  useEffect(() => {
    if (!open || !patternId || !patternQuery.data) return;
    const pattern = patternQuery.data;
    const patternDays = toWeekdayNumbers(pattern.daysOfWeek);
    if (patternDays.length > 0) {
      setSelectedDays(patternDays);
    }
    setSeriesStartDate(parseScheduleDateOnly(pattern.startDate, startDayjs));
    if (pattern.repeatType === 'UntilDate') {
      setRepeatUntilType('UntilDate');
      setSeriesEndDate(
        parseScheduleDateOnly(pattern.endDate, startDayjs.add(1, 'month')),
      );
    } else {
      setRepeatUntilType(
        pattern.repeatType === 'AfterOccurrences'
          ? 'AfterOccurrences'
          : 'Occurrences',
      );
      setOccurrences(
        pattern.occurrences && pattern.occurrences > 0
          ? pattern.occurrences
          : 4,
      );
    }
  }, [open, patternId, patternQuery.data, startDayjs]);
  const fingerprint = useMemo(
    () =>
      JSON.stringify({
        isRecurring,
        date: date?.format('YYYY-MM-DD'),
        start: startTime?.format('HH:mm'),
        end: endTime?.format('HH:mm'),
        venue: venuePayload(venue),
        ...(isRecurring
          ? {
              days: selectedDays,
              seriesStart: seriesStartTime.format('HH:mm'),
              seriesEnd: seriesEndTime.format('HH:mm'),
              repeatUntilType,
              occurrences,
              seriesEndDate: seriesEndDate?.format('YYYY-MM-DD'),
            }
          : {}),
      }),
    [
      date,
      endTime,
      isRecurring,
      venue,
      occurrences,
      repeatUntilType,
      selectedDays,
      seriesEndDate,
      seriesEndTime,
      seriesStartTime,
      startTime,
    ],
  );
  useEffect(() => {
    if (!open || !session || !date || !startTime || !endTime) return;
    if (originalFingerprintRef.current === null) {
      originalFingerprintRef.current = fingerprint;
      onDirtyChange?.(false);
      return;
    }
    onDirtyChange?.(originalFingerprintRef.current !== fingerprint);
  }, [date, endTime, fingerprint, onDirtyChange, open, session, startTime]);
  useEffect(() => {
    if (!open || !session) {
      onCalendarDraftChange?.(null);
      return;
    }
    if (isRecurring && patternId) {
      onCalendarDraftChange?.({
        scope: 'pattern',
        slots: (patternPreview?.slots ?? []).map(toCalendarPreviewSlot),
        sourceSessionIds: patternPreview?.affectedSessionIds ?? [],
      });
      return;
    }
    if (isRecurring) {
      onCalendarDraftChange?.({
        scope: 'pattern',
        slots: buildPreviewSlots(affectedDates, seriesStartTime, seriesEndTime),
      });
      return;
    }
    onCalendarDraftChange?.(
      !hasCalendarDraft || !date || !startTime || !endTime
        ? null
        : {
            scope: 'single',
            slots: buildPreviewSlots([date], startTime, endTime),
          },
    );
  }, [
    affectedDates,
    date,
    endTime,
    hasCalendarDraft,
    isRecurring,
    onCalendarDraftChange,
    open,
    patternId,
    patternPreview,
    seriesEndTime,
    seriesStartTime,
    session,
    startTime,
  ]);

  const resetToOriginalSession = () => {
    if (!session) return;
    setErrorMsg(null);
    setDate(startDayjs);
    setStartTime(startDayjs);
    setEndTime(endDayjs);
    setVenue(venueValueOf(session.location, session.meetingLink));
    setShowVenueErrors(false);
    setHasCalendarDraft(false);
  };
  const syncEndTime = (next: Dayjs | null) => {
    if (next) {
      setStartTime(next);
      setEndTime(next.add(currentSingleDuration, 'minute'));
      setHasCalendarDraft(true);
    }
  };
  const syncSeriesEndTime = (next: Dayjs | null) => {
    if (next) {
      setSeriesStartTime(next);
      setSeriesEndTime(next.add(durationMinutes, 'minute'));
    }
  };
  const changeDate = (next: Dayjs | null) => {
    if (!next) return;
    const freshNow = parseUtcToScheduleDayjs(new Date().toISOString());
    if (next.isBefore(freshNow, 'day')) return;
    if (next.isSame(freshNow, 'day')) {
      if (!canFitScheduleToday(freshNow, currentSingleDuration)) {
        setErrorMsg(PAST_SCHEDULE_ERROR);
        return;
      }
      const nextSlot = getNextFutureScheduleSlot(freshNow);
      if (!startTime || !isFutureScheduleStart(next, startTime, freshNow)) {
        setStartTime(nextSlot);
        setEndTime(nextSlot.add(currentSingleDuration, 'minute'));
      }
    }
    setErrorMsg(null);
    setDate(next.startOf('day'));
    setHasCalendarDraft(true);
  };
  const setDateByWeekday = (weekday: number) => {
    if (!date) return;
    const monday = date.startOf('week').add(1, 'day');
    const next = (
      weekday === 0 ? monday.add(6, 'day') : monday.add(weekday - 1, 'day')
    ).startOf('day');
    changeDate(next);
  };
  const disabledTimeBefore = (
    minimum: Dayjs | null,
    selectedDate: Dayjs | null,
  ) => {
    if (!minimum || !selectedDate) return {};
    if (selectedDate.isBefore(minimum, 'day'))
      return {
        disabledHours: () => Array.from({ length: 24 }, (_, hour) => hour),
      };
    if (!selectedDate.isSame(minimum, 'day')) return {};
    return {
      disabledHours: () =>
        Array.from({ length: minimum.hour() }, (_, hour) => hour),
      disabledMinutes: (hour: number) =>
        hour === minimum.hour()
          ? Array.from({ length: minimum.minute() }, (_, minute) => minute)
          : [],
    };
  };
  const disabledTimeOfDayBefore = (minimum: Dayjs | null) =>
    minimum
      ? {
          disabledHours: () =>
            Array.from({ length: minimum.hour() }, (_, hour) => hour),
          disabledMinutes: (hour: number) =>
            hour === minimum.hour()
              ? Array.from({ length: minimum.minute() }, (_, minute) => minute)
              : [],
        }
      : {};
  const disabledDate = (candidate: Dayjs) => {
    const freshNow = parseUtcToScheduleDayjs(new Date().toISOString());
    return (
      candidate.isBefore(freshNow, 'day') ||
      (candidate.isSame(freshNow, 'day') &&
        !canFitScheduleToday(freshNow, currentSingleDuration))
    );
  };
  const disabledStartTime = () => {
    const freshNow = parseUtcToScheduleDayjs(new Date().toISOString());
    if (!date?.isSame(freshNow, 'day')) return {};
    if (!canFitScheduleToday(freshNow, currentSingleDuration))
      return {
        disabledHours: () => Array.from({ length: 24 }, (_, hour) => hour),
      };
    return disabledTimeBefore(getNextFutureScheduleSlot(freshNow), date);
  };
  const disabledEndTime = () =>
    disabledTimeOfDayBefore(startTime?.add(1, 'minute') ?? null);
  const firstSeriesDate = affectedDates[0] ?? null;
  const disabledSeriesStartTime = () => {
    const freshNow = parseUtcToScheduleDayjs(new Date().toISOString());
    if (!firstSeriesDate?.isSame(freshNow, 'day')) return {};
    if (!canFitScheduleToday(freshNow, durationMinutes))
      return {
        disabledHours: () => Array.from({ length: 24 }, (_, hour) => hour),
      };
    return disabledTimeBefore(
      getNextFutureScheduleSlot(freshNow),
      firstSeriesDate,
    );
  };
  const disabledSeriesEndTime = () =>
    disabledTimeOfDayBefore(seriesStartTime.add(1, 'minute'));
  const selectSeriesWeekday = (weekday: number) => {
    if (patternId) {
      const slot = seriesSlotDayRef.current ?? startDayjs.day();
      if (weekday === slot) return;
      const isNewDay = !selectedDays.includes(weekday);
      if (isNewDay) {
        const nextDates = getOccurrenceDates(
          seriesStartDate,
          weekday,
          repeatUntilType,
          occurrences,
          seriesEndDate,
        );
        const firstDate =
          getAffectedOccurrenceDates(nextDates, startDayjs)[0] ?? null;
        const freshNow = parseUtcToScheduleDayjs(new Date().toISOString());
        if (
          firstDate?.isSame(freshNow, 'day') &&
          !isFutureScheduleStart(firstDate, seriesStartTime, freshNow)
        ) {
          const nextSlot = getNextFutureScheduleSlot(freshNow);
          if (!nextSlot.add(durationMinutes, 'minute').isSame(freshNow, 'day')) {
            setErrorMsg(PAST_SCHEDULE_ERROR);
            return;
          }
          setSeriesStartTime(nextSlot);
          setSeriesEndTime(nextSlot.add(durationMinutes, 'minute'));
        }
      }
      setErrorMsg(null);
      setSelectedDays((current) => replaceWeekdaySlot(current, slot, weekday));
      seriesSlotDayRef.current = weekday;
      return;
    }
    const isRemoving = selectedDays.includes(weekday);
    if (!isRemoving) {
      const nextDates = getOccurrenceDates(
        seriesStartDate,
        weekday,
        repeatUntilType,
        occurrences,
        seriesEndDate,
      );
      const firstDate =
        getAffectedOccurrenceDates(nextDates, startDayjs)[0] ?? null;
      const freshNow = parseUtcToScheduleDayjs(new Date().toISOString());
      if (
        firstDate?.isSame(freshNow, 'day') &&
        !isFutureScheduleStart(firstDate, seriesStartTime, freshNow)
      ) {
        const nextSlot = getNextFutureScheduleSlot(freshNow);
        if (!nextSlot.add(durationMinutes, 'minute').isSame(freshNow, 'day')) {
          setErrorMsg(PAST_SCHEDULE_ERROR);
          return;
        }
        setSeriesStartTime(nextSlot);
        setSeriesEndTime(nextSlot.add(durationMinutes, 'minute'));
      }
    }
    setErrorMsg(null);
    setSelectedDays((current) =>
      current.includes(weekday)
        ? current.filter((day) => day !== weekday)
        : [...current, weekday],
    );
  };
  const enableRecurringEdit = () => {
    if (date && startTime && endTime) {
      const patternDays = toWeekdayNumbers(patternQuery.data?.daysOfWeek ?? []);
      seriesSlotDayRef.current = startDayjs.day();
      setErrorMsg(null);
      setSelectedDays(
        patternId && patternDays.length > 0 ? patternDays : [date.day()],
      );
      setSeriesStartTime(startTime);
      setSeriesEndTime(endTime);
      setHasCalendarDraft(false);
      setIsRecurring(true);
    }
  };
  const venueFieldErrors = venueErrors(venue);
  const validateVenue = () => {
    const venueError = firstVenueError(venueFieldErrors);
    if (!venueError) return true;
    setShowVenueErrors(true);
    setErrorMsg(venueError);
    return false;
  };
  const validateSeriesInput = () => {
    const freshNow = parseUtcToScheduleDayjs(new Date().toISOString());
    const isUnchangedSeriesStart = startDayjs.isBefore(freshNow, 'day');
    if (
      !isUnchangedSeriesStart &&
      affectedDates.some((affectedDate) =>
        combineScheduleDateAndTime(affectedDate, seriesStartTime).isBefore(
          getNextFutureScheduleSlot(freshNow),
        ),
      )
    ) {
      setErrorMsg(PAST_SCHEDULE_ERROR);
      return false;
    }
    if (
      selectedDays.length < 1 ||
      seriesEndTime.diff(seriesStartTime, 'minute') <= 0 ||
      (repeatUntilType !== 'UntilDate' &&
        (!occurrences || occurrences < 1 || occurrences > 50)) ||
      (repeatUntilType === 'UntilDate' &&
        (!seriesEndDate ||
          !seriesEndDate.isAfter(seriesStartDate, 'day') ||
          seriesEndDate.isAfter(seriesStartDate.add(6, 'month'))))
    ) {
      setErrorMsg('Thông tin lịch lặp không hợp lệ. Vui lòng kiểm tra lại.');
      return false;
    }
    return validateVenue();
  };
  const buildSeriesPayload = (): UpdatePatternPayload | null => {
    if (!patternId || !patternQuery.data) {
      setErrorMsg(
        'Không thể tải lịch lặp hiện tại. Bạn vẫn có thể chọn “Chỉ buổi này” để sửa riêng buổi này.',
      );
      return null;
    }
    if (!validateSeriesInput()) return null;
    return {
      daysOfWeek: selectedDays.slice().sort((a, b) => a - b),
      startTime: seriesStartTime.format('HH:mm'),
      endTime: seriesEndTime.format('HH:mm'),
      repeatType: repeatUntilType,
      occurrences: repeatUntilType !== 'UntilDate' ? occurrences : null,
      endDate:
        repeatUntilType === 'UntilDate' && seriesEndDate
          ? seriesEndDate.format('YYYY-MM-DD')
          : null,
      ...venuePayload(venue),
      startDate: seriesStartDate.format('YYYY-MM-DD'),
      effectiveFrom: startDayjs.format('YYYY-MM-DD'),
    };
  };
  const buildConvertPayload = (): ConvertToRecurringPayload | null => {
    if (!validateSeriesInput()) return null;
    return {
      daysOfWeek: selectedDays.slice().sort((a, b) => a - b),
      startTime: seriesStartTime.format('HH:mm'),
      endTime: seriesEndTime.format('HH:mm'),
      startDate: startDayjs.format('YYYY-MM-DD'),
      repeatType: repeatUntilType,
      occurrences: repeatUntilType !== 'UntilDate' ? occurrences : null,
      endDate:
        repeatUntilType === 'UntilDate' && seriesEndDate
          ? seriesEndDate.format('YYYY-MM-DD')
          : null,
      ...venuePayload(venue),
    };
  };
  const submitSingle = async () => {
    if (
      !session ||
      !date ||
      !startTime ||
      !endTime ||
      endTime.diff(startTime, 'minute') <= 0
    ) {
      setErrorMsg('Vui lòng chọn đầy đủ ngày học và khung giờ hợp lệ.');
      return;
    }
    if (!validateVenue()) return;

    const freshNow = parseUtcToScheduleDayjs(new Date().toISOString());
    const targetStart = combineScheduleDateAndTime(date, startTime);
    const isUnchangedLegacyStart =
      targetStart.isSame(startDayjs, 'minute') &&
      startDayjs.isBefore(freshNow, 'day');

    if (
      !isUnchangedLegacyStart &&
      !isFutureScheduleStart(date, startTime, freshNow)
    ) {
      setErrorMsg(PAST_SCHEDULE_ERROR);
      return;
    }

    const payload: UpdateSessionPayload = {
      startDateTime: combineScheduleLocalDateTimeToUtcIso(date, startTime),
      endDateTime: combineScheduleLocalDateTimeToUtcIso(date, endTime),
      ...venuePayload(venue),
    };

    setErrorMsg(null);
    try {
      await updateSessionMutation.mutateAsync(payload);
      onSuccess(date);
    } catch (error) {
      setErrorMsg(getScheduleEditApiErrorMessage(error));
    }
  };

  const submitConvertToRecurring = async () => {
    const payload = buildConvertPayload();
    if (!payload || !session) return;

    setErrorMsg(null);
    try {
      onSuccess(
        startDayjs,
        await convertToRecurringMutation.mutateAsync(payload),
      );
    } catch (error) {
      setErrorMsg(getScheduleEditApiErrorMessage(error));
    }
  };

  const submitRecurring = async () => {
    if (!patternId) {
      await submitConvertToRecurring();
      return;
    }
    const payload = buildSeriesPayload();
    if (!payload || !session) return;

    setErrorMsg(null);
    try {
      onSuccess(startDayjs, await updatePatternMutation.mutateAsync(payload));
    } catch (error) {
      setErrorMsg(getScheduleEditApiErrorMessage(error));
    }
  };
  return {
    errorMsg,
    setErrorMsg,
    isRecurring,
    setIsRecurring,
    date,
    setDate: changeDate,
    startTime,
    endTime,
    setEndTime,
    venue,
    setVenue,
    venueErrors: showVenueErrors ? venueFieldErrors : undefined,
    selectedDays,
    setSelectedDays: selectSeriesWeekday,
    seriesStartDate,
    seriesStartTime,
    seriesEndTime,
    setSeriesEndTime,
    repeatUntilType,
    setRepeatUntilType,
    occurrences,
    setOccurrences,
    seriesEndDate,
    setSeriesEndDate,
    patternId,
    patternQuery,
    startDayjs,
    durationMinutes,
    nowSchedule,
    affectedDates,
    affectedSummary: buildAffectedSummary(
      patternId,
      patternPreview,
      affectedDates.length,
    ),
    affectedCount: patternPreview
      ? patternPreview.slots.length + patternPreview.deletedCount
      : affectedDates.length,
    patternPreviewConflict: patternPreview?.conflictMessage ?? null,
    previewQuery,
    previewConflicts,
    isConvertingToRecurring,
    sourceMoveTargetOnConvert,
    isPending:
      updateSessionMutation.isPending ||
      updatePatternMutation.isPending ||
      convertToRecurringMutation.isPending,
    isLoadingSession: !session || !date || !startTime || !endTime,
    isPatternUnavailable:
      isRecurring &&
      Boolean(patternId) &&
      (patternQuery.isLoading || !patternQuery.data),
    repeatSummary:
      repeatUntilType === 'UntilDate'
        ? `Lặp đến ${seriesEndDate?.format('DD/MM/YYYY') ?? 'chưa chọn ngày'}`
        : patternId
          ? `Còn ${occurrences} buổi`
          : `Lặp ${occurrences} buổi`,
    resetToOriginalSession,
    syncEndTime,
    syncSeriesEndTime,
    setDateByWeekday,
    disabledDate,
    disabledStartTime,
    disabledEndTime,
    disabledSeriesStartTime,
    disabledSeriesEndTime,
    enableRecurringEdit,
    submitSingle,
    submitRecurring,
  };
}
