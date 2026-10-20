import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useConvertToRecurringMutation,
  useScheduleCalendar,
  useSchedulePattern,
  useUpdatePatternMutation,
  useUpdateSessionMutation,
} from './useSchedules';
import type {
  ConvertToRecurringPayload,
  ConvertToRecurringResultDto,
  PatternRepeatType,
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
  getScheduleEditApiErrorMessage,
  PAST_SCHEDULE_ERROR,
} from '../utils/scheduleError.utils';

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

function resolveLocationMode(
  location: string | null | undefined,
  meetingLink: string | null | undefined,
): 'offline' | 'online' {
  if (meetingLink?.trim() || location?.trim().toLowerCase() === 'online') {
    return 'online';
  }
  return 'offline';
}

function placePayload(
  mode: 'offline' | 'online',
  location: string,
  meetingLink: string,
) {
  return mode === 'online'
    ? { location: 'Online', meetingLink: meetingLink.trim() || null }
    : { location: location.trim() || null, meetingLink: null };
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
  const [locationMode, setLocationMode] = useState<'offline' | 'online'>('offline');
  const [location, setLocation] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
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
      isRecurring && selectedDays.length === 1
        ? getOccurrenceDates(
            seriesStartDate,
            selectedDays[0],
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
  const affectedDates = useMemo(() => {
    if (!isRecurring) return date ? [date.startOf('day')] : [];
    const dates = getAffectedOccurrenceDates(occurrenceDates, startDayjs);
    if (
      patternId ||
      !startDayjs.isValid() ||
      dates.some((item) => item.isSame(startDayjs, 'day'))
    ) {
      return dates;
    }
    return [startDayjs.startOf('day'), ...dates];
  }, [date, isRecurring, occurrenceDates, patternId, startDayjs]);
  const keepsSourceDateOnConvert =
    isConvertingToRecurring &&
    selectedDays.length === 1 &&
    selectedDays[0] !== startDayjs.day();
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
          ),
    [
      affectedDates,
      endTime,
      isRecurring,
      patternId,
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
    onDirtyChange?.(false);
    setErrorMsg(null);
    setIsRecurring(false);
    setDate(startDayjs);
    setStartTime(startDayjs);
    setEndTime(endDayjs);
    setHasCalendarDraft(false);
    setLocationMode(resolveLocationMode(session.location, session.meetingLink));
    setLocation(session.location ?? '');
    setMeetingLink(session.meetingLink ?? '');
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
      setSelectedDays([nextDate.day()]);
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
  ]);
  useEffect(() => {
    onCalendarSlotSelectionEnabledChange?.(open && Boolean(session));
  }, [onCalendarSlotSelectionEnabledChange, open, session]);
  useEffect(() => {
    if (!open || !patternId || !patternQuery.data) return;
    const pattern = patternQuery.data;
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
        locationMode,
        location,
        meetingLink,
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
      location,
      locationMode,
      meetingLink,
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
    setLocationMode(resolveLocationMode(session.location, session.meetingLink));
    setLocation(session.location ?? '');
    setMeetingLink(session.meetingLink ?? '');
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
    setErrorMsg(null);
    setSelectedDays([weekday]);
  };
  const enableRecurringEdit = () => {
    if (date && startTime && endTime) {
      setErrorMsg(null);
      setSelectedDays([date.day()]);
      setSeriesStartTime(startTime);
      setSeriesEndTime(endTime);
      setHasCalendarDraft(false);
      setIsRecurring(true);
    }
  };
  const validateMeetingLink = () => {
    if (locationMode !== 'online' || !meetingLink.trim()) return true;
    try {
      new URL(meetingLink.trim());
      return true;
    } catch {
      setErrorMsg('Link học online phải là URL hợp lệ (https://...)');
      return false;
    }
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
      selectedDays.length !== 1 ||
      seriesEndTime.diff(seriesStartTime, 'minute') <= 0 ||
      (repeatUntilType !== 'UntilDate' &&
        (!occurrences || occurrences < 1 || occurrences > 50)) ||
      (repeatUntilType === 'UntilDate' &&
        (!seriesEndDate ||
          !seriesEndDate.isAfter(seriesStartDate, 'day') ||
          seriesEndDate.isAfter(seriesStartDate.add(6, 'month')))) ||
      !validateMeetingLink()
    ) {
      setErrorMsg(
        errorMsg ?? 'Thông tin lịch lặp không hợp lệ. Vui lòng kiểm tra lại.',
      );
      return false;
    }
    return true;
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
      ...placePayload(locationMode, location, meetingLink),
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
      ...placePayload(locationMode, location, meetingLink),
    };
  };
  const submitSingle = async () => {
    if (
      !session ||
      !date ||
      !startTime ||
      !endTime ||
      endTime.diff(startTime, 'minute') <= 0 ||
      !validateMeetingLink()
    ) {
      if (!errorMsg) {
        setErrorMsg('Vui lòng chọn đầy đủ ngày học và khung giờ hợp lệ.');
      }
      return;
    }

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
      ...placePayload(locationMode, location, meetingLink),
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
    locationMode,
    setLocationMode,
    location,
    setLocation,
    meetingLink,
    setMeetingLink,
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
    previewQuery,
    previewConflicts,
    isConvertingToRecurring,
    keepsSourceDateOnConvert,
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
