import { useEffect, useMemo, useState } from 'react';
import { CloseOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import {
  DatePicker,
  Input,
  InputNumber,
  Radio,
  Select,
  TimePicker,
  message,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useCreateScheduleMutation } from '../../hooks/useTeacherSchedules';
import {
  getExistingSessionDay,
  getExistingSessionMinutes,
} from '../../utils/sessionOverlap.utils';
import { getEarliestDateFromSelectedDays } from '../../utils/scheduleDateTime.utils';
import { getScheduleApiErrorMessage } from '../../utils/scheduleError.utils';
import type {
  CreateDailyScheduleDto,
  CreateScheduleInputDto,
  MyScheduleClassDto,
  ScheduleSessionDto,
} from '../../types/schedule.types';

interface TimeSlotItem {
  id: string;
  startTime: Dayjs | null;
  endTime: Dayjs | null;
}

export interface AddedGridCellEvent {
  dateIso: string;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  timestamp: number;
}

interface CreateSchedulePanelProps {
  open: boolean;
  onClose: () => void;
  classes: MyScheduleClassDto[];
  existingSessions?: ScheduleSessionDto[];
  defaultClassId?: string;
  defaultStartDate?: Dayjs | string;
  initialDateIso?: string;
  initialHour?: number;
  addedGridCell?: AddedGridCellEvent | null;
  onDraftSessionsChange?: (draftSessions: ScheduleSessionDto[]) => void;
}

const dayOfWeekMap: Record<number, string> = {
  1: 'T2',
  2: 'T3',
  3: 'T4',
  4: 'T5',
  5: 'T6',
  6: 'T7',
  0: 'CN',
};

const dayOfWeekFullMap: Record<number, string> = {
  1: 'Thứ 2',
  2: 'Thứ 3',
  3: 'Thứ 4',
  4: 'Thứ 5',
  5: 'Thứ 6',
  6: 'Thứ 7',
  0: 'Chủ nhật',
};

function getWeekMonday(d: Dayjs): Dayjs {
  const day = d.day();
  const diff = day === 0 ? -6 : 1 - day;
  return d.add(diff, 'day').startOf('day');
}

export function CreateSchedulePanel({
  open,
  onClose,
  classes,
  existingSessions = [],
  defaultClassId,
  defaultStartDate,
  initialDateIso,
  initialHour,
  addedGridCell,
  onDraftSessionsChange,
}: CreateSchedulePanelProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    defaultClassId || classes[0]?.classId || '',
  );
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [timeSlotsByDay, setTimeSlotsByDay] = useState<
    Record<number, TimeSlotItem[]>
  >({});

  const [isRecurring, setIsRecurring] = useState<boolean>(false); // False = Không lặp lại (Image 4), True = Lặp lại (Image 3)
  const [startDate, setStartDate] = useState<Dayjs>(
    defaultStartDate ? dayjs(defaultStartDate) : dayjs(),
  );
  const [repeatUntilType, setRepeatUntilType] = useState<
    'Occurrences' | 'UntilDate'
  >('Occurrences');
  const [occurrences, setOccurrences] = useState<number>(1);
  const [endDate, setEndDate] = useState<Dayjs | null>(dayjs().add(1, 'month'));
  const [location, setLocation] = useState<string>('Phòng A');
  const [meetingLink, setMeetingLink] = useState<string>('');

  const createMutation = useCreateScheduleMutation();

  // Reset and sync date when panel opens or initial props change
  useEffect(() => {
    if (!open) {
      onDraftSessionsChange?.([]);
      return;
    }

    const baseDate = initialDateIso
      ? dayjs(initialDateIso)
      : defaultStartDate
        ? dayjs(defaultStartDate)
        : dayjs();

    setStartDate(baseDate);

    // Only create default initial slot if addedGridCell or initialDateIso is provided
    if (!addedGridCell) {
      if (initialDateIso && initialHour !== undefined) {
        const dayVal = baseDate.day();
        setSelectedDays([dayVal]);
        const startH = initialHour;
        const endH = startH + 1;
        const startStr = `${String(startH).padStart(2, '0')}:00`;
        const endStr = `${String(endH).padStart(2, '0')}:00`;

        setTimeSlotsByDay({
          [dayVal]: [
            {
              id: `${dayVal}-${Date.now()}`,
              startTime: dayjs(startStr, 'HH:mm'),
              endTime: dayjs(endStr, 'HH:mm'),
            },
          ],
        });
      } else {
        setSelectedDays([]);
        setTimeSlotsByDay({});
      }
    }
  }, [
    open,
    defaultStartDate,
    initialDateIso,
    initialHour,
    addedGridCell,
    onDraftSessionsChange,
  ]);

  // Handle cell clicks from grid with smart deduplication & start time update
  useEffect(() => {
    if (!open || !addedGridCell) return;

    const targetDate = dayjs(addedGridCell.dateIso);
    const dayVal = targetDate.day();

    setSelectedDays((prev) =>
      prev.includes(dayVal) ? prev : [...prev, dayVal],
    );

    const startStr = `${String(addedGridCell.startHour).padStart(2, '0')}:${String(addedGridCell.startMinute).padStart(2, '0')}`;
    const endStr = `${String(addedGridCell.endHour).padStart(2, '0')}:${String(addedGridCell.endMinute).padStart(2, '0')}`;

    setTimeSlotsByDay((prev) => {
      const existing = prev[dayVal] || [];

      // Check if a slot with the exact same startTime already exists
      const existingIndex = existing.findIndex(
        (slot) => slot.startTime?.format('HH:mm') === startStr,
      );

      if (existingIndex >= 0) {
        const updated = [...existing];
        updated[existingIndex] = {
          ...updated[existingIndex],
          endTime: dayjs(endStr, 'HH:mm'),
        };
        return {
          ...prev,
          [dayVal]: updated,
        };
      }

      const newSlot: TimeSlotItem = {
        id: `${dayVal}-${Date.now()}-${Math.random()}`,
        startTime: dayjs(startStr, 'HH:mm'),
        endTime: dayjs(endStr, 'HH:mm'),
      };

      return {
        ...prev,
        [dayVal]: [...existing, newSlot],
      };
    });
  }, [addedGridCell, open]);

  // Emit draft sessions for ghost card rendering on grid
  useEffect(() => {
    if (!open) {
      onDraftSessionsChange?.([]);
      return;
    }

    const selectedClassObj =
      classes.find((c) => c.classId === selectedClassId) || classes[0];
    const classNameStr = selectedClassObj?.className || 'Lớp học';

    const drafts: ScheduleSessionDto[] = [];
    const baseWeekMonday = getWeekMonday(startDate);

    // Calculate max weeks to generate for draft preview
    let maxWeeks = 1;
    if (isRecurring) {
      if (repeatUntilType === 'Occurrences' && occurrences) {
        maxWeeks = Math.min(occurrences, 20);
      } else if (repeatUntilType === 'UntilDate' && endDate) {
        const diffWeeks = endDate.diff(baseWeekMonday, 'week') + 1;
        maxWeeks = Math.max(1, Math.min(diffWeeks, 20));
      } else {
        maxWeeks = 4;
      }
    }

    for (let w = 0; w < maxWeeks; w += 1) {
      const currentWeekMonday = baseWeekMonday.add(w, 'week');

      selectedDays.forEach((dayVal) => {
        const slots = timeSlotsByDay[dayVal] || [];
        const diffDays = dayVal === 0 ? 6 : dayVal - 1;
        const slotDate = currentWeekMonday.add(diffDays, 'day');

        if (
          isRecurring &&
          repeatUntilType === 'UntilDate' &&
          endDate &&
          slotDate.isAfter(endDate, 'day')
        ) {
          return;
        }

        const dateIsoStr = slotDate.format('YYYY-MM-DD');

        slots.forEach((slot, index) => {
          if (!slot.startTime || !slot.endTime) return;
          const startStr = `${dateIsoStr}T${slot.startTime.format('HH:mm:00')}`;
          const endStr = `${dateIsoStr}T${slot.endTime.format('HH:mm:00')}`;

          if (dayjs(startStr).isBefore(dayjs(), 'minute')) {
            return;
          }

          drafts.push({
            sessionId: `draft-${dayVal}-${w}-${index}-${dateIsoStr}`,
            classId: selectedClassId,
            className: isRecurring ? `${classNameStr} (Lặp)` : classNameStr,
            subjectName: '',
            startDateTime: startStr,
            endDateTime: endStr,
            status: 'Scheduled',
            isOnline: Boolean(meetingLink),
            location,
          });
        });
      });
    }

    onDraftSessionsChange?.(drafts);
  }, [
    open,
    selectedClassId,
    selectedDays,
    timeSlotsByDay,
    startDate,
    isRecurring,
    repeatUntilType,
    occurrences,
    endDate,
    classes,
    location,
    meetingLink,
    onDraftSessionsChange,
  ]);

  const toggleDaySelection = (dayVal: number) => {
    const isRemoving = selectedDays.includes(dayVal);
    const nextDays = isRemoving
      ? selectedDays.filter((d) => d !== dayVal)
      : [...selectedDays, dayVal];

    setSelectedDays(nextDays);

    // Auto-sync startDate to match the earliest selected day in the week
    if (nextDays.length > 0) {
      const baseMonday = startDate.startOf('week').add(1, 'day');
      const earliestDate = getEarliestDateFromSelectedDays(
        nextDays,
        baseMonday,
      );
      setStartDate(earliestDate);
    }

    setTimeSlotsByDay((prev) => {
      if (isRemoving) {
        const next = { ...prev };
        delete next[dayVal];
        return next;
      }
      return {
        ...prev,
        [dayVal]: prev[dayVal] || [],
      };
    });
  };

  const addTimeSlot = (dayVal: number) => {
    const existing = timeSlotsByDay[dayVal] || [];
    let defaultStart: Dayjs | null = null;
    let defaultEnd: Dayjs | null = null;

    if (existing.length > 0) {
      const validEndTimes = existing
        .map((s) => s.endTime)
        .filter((t): t is Dayjs => Boolean(t))
        .sort(
          (a, b) => a.hour() * 60 + a.minute() - (b.hour() * 60 + b.minute()),
        );

      if (validEndTimes.length > 0) {
        const lastEnd = validEndTimes[validEndTimes.length - 1];
        defaultStart = lastEnd;
        defaultEnd = lastEnd.add(90, 'minute');
      }
    }

    const newSlot: TimeSlotItem = {
      id: `${dayVal}-${Date.now()}`,
      startTime: defaultStart,
      endTime: defaultEnd,
    };

    setTimeSlotsByDay((prev) => ({
      ...prev,
      [dayVal]: [...(prev[dayVal] || []), newSlot],
    }));
  };

  const removeTimeSlot = (dayVal: number, slotId: string) => {
    setTimeSlotsByDay((prev) => {
      const current = prev[dayVal] || [];
      return {
        ...prev,
        [dayVal]: current.filter((s) => s.id !== slotId),
      };
    });
  };

  const updateTimeSlot = (
    dayVal: number,
    slotId: string,
    field: 'startTime' | 'endTime',
    value: Dayjs | null,
  ) => {
    setTimeSlotsByDay((prev) => {
      const current = prev[dayVal] || [];
      const currentSlot = current.find((slot) => slot.id === slotId);
      if (!currentSlot) return prev;

      const candidate = { ...currentSlot, [field]: value };

      if (candidate.startTime) {
        const diffDays = dayVal === 0 ? 6 : dayVal - 1;
        const baseWeekMonday = getWeekMonday(startDate);
        const slotDate = baseWeekMonday.add(diffDays, 'day');
        const slotStartDateTime = dayjs(
          `${slotDate.format('YYYY-MM-DD')} ${candidate.startTime.format('HH:mm')}`,
          'YYYY-MM-DD HH:mm',
        );

        if (slotStartDateTime.isBefore(dayjs(), 'minute')) {
          message.warning(
            `Khung giờ ${candidate.startTime.format('HH:mm')} ngày ${slotDate.format('DD/MM/YYYY')} đã qua trong quá khứ.`,
          );
          return prev;
        }
      }

      if (candidate.startTime && candidate.endTime) {
        const candidateStart =
          candidate.startTime.hour() * 60 + candidate.startTime.minute();
        const candidateEnd =
          candidate.endTime.hour() * 60 + candidate.endTime.minute();

        if (candidateEnd <= candidateStart) {
          message.warning('Giờ kết thúc phải sau giờ bắt đầu.');
        }

        const existingConflict = existingSessions.find((session) => {
          if (getExistingSessionDay(session) !== dayVal) return false;
          const existingTime = getExistingSessionMinutes(session);
          return (
            Math.max(candidateStart, existingTime.start) <
            Math.min(candidateEnd, existingTime.end)
          );
        });

        if (existingConflict) {
          message.warning(
            `Khung giờ này trùng với lớp ${existingConflict.className} (${getExistingSessionMinutes(existingConflict).label}).`,
          );
          return prev;
        }

        const draftConflict = current.find((slot) => {
          if (slot.id === slotId || !slot.startTime || !slot.endTime)
            return false;
          const slotStart =
            slot.startTime.hour() * 60 + slot.startTime.minute();
          const slotEnd = slot.endTime.hour() * 60 + slot.endTime.minute();
          return (
            Math.max(candidateStart, slotStart) <
            Math.min(candidateEnd, slotEnd)
          );
        });

        if (draftConflict && draftConflict.startTime && draftConflict.endTime) {
          const originalStartTimeStr = candidate.startTime.format('HH:mm');
          const durationMins =
            candidateEnd - candidateStart > 0
              ? candidateEnd - candidateStart
              : 120;
          const adjustedStart = draftConflict.endTime;
          const adjustedEnd = draftConflict.endTime.add(durationMins, 'minute');

          candidate.startTime = adjustedStart;
          candidate.endTime = adjustedEnd;

          message.info(
            `Khung giờ ${originalStartTimeStr} bị trùng với khung giờ ${draftConflict.startTime.format('HH:mm')}-${draftConflict.endTime.format('HH:mm')}. Hệ thống đã tự động điều chỉnh giờ bắt đầu sang ${adjustedStart.format('HH:mm')}.`,
          );
        }
      }

      return {
        ...prev,
        [dayVal]: current.map((slot) =>
          slot.id === slotId ? candidate : slot,
        ),
      };
    });
  };

  // Overlap validation helper
  const checkOverlap = (): boolean => {
    const baseWeekMonday = getWeekMonday(startDate);
    const now = dayjs();

    for (const day of selectedDays) {
      const slots = timeSlotsByDay[day] || [];

      if (slots.length === 0) {
        message.error(
          `Vui lòng thêm ít nhất 1 khung giờ cho ${dayOfWeekFullMap[day]}.`,
        );
        return true;
      }

      const diffDays = day === 0 ? 6 : day - 1;
      const targetDate = baseWeekMonday.add(diffDays, 'day');

      for (let i = 0; i < slots.length; i += 1) {
        const s1 = slots[i];

        if (!s1.startTime || !s1.endTime) {
          message.error(
            `Vui lòng chọn đầy đủ giờ bắt đầu và giờ kết thúc cho ${dayOfWeekFullMap[day]}.`,
          );
          return true;
        }

        const slotStartDateTime = dayjs(
          `${targetDate.format('YYYY-MM-DD')} ${s1.startTime.format('HH:mm')}`,
          'YYYY-MM-DD HH:mm',
        );

        if (slotStartDateTime.isBefore(now, 'minute')) {
          message.warning(
            `Khung giờ ${s1.startTime.format('HH:mm')} ngày ${targetDate.format('DD/MM/YYYY')} đã qua trong quá khứ. Vui lòng chọn thời gian tương lai.`,
          );
          return true;
        }

        const s1Start = s1.startTime.hour() * 60 + s1.startTime.minute();
        const s1End = s1.endTime.hour() * 60 + s1.endTime.minute();

        if (s1End <= s1Start) {
          message.error(
            `Khung giờ học trên ${dayOfWeekFullMap[day]} không hợp lệ (Giờ kết thúc phải sau giờ bắt đầu).`,
          );
          return true;
        }

        const conflictingSession = existingSessions.find((session) => {
          const sessionStart = dayjs(session.startDateTime);
          const sessionEnd = dayjs(session.endDateTime);
          if (
            !sessionStart.isValid() ||
            !sessionEnd.isValid() ||
            getExistingSessionDay(session) !== day
          ) {
            return false;
          }

          const existingTime = getExistingSessionMinutes(session);
          return (
            Math.max(s1Start, existingTime.start) <
            Math.min(s1End, existingTime.end)
          );
        });

        if (conflictingSession) {
          message.error(
            `${dayOfWeekFullMap[day]} ${s1.startTime.format('HH:mm')}-${s1.endTime.format('HH:mm')} trùng với lớp ${conflictingSession.className} (${getExistingSessionMinutes(conflictingSession).label}).`,
          );
          return true;
        }

        for (let j = i + 1; j < slots.length; j += 1) {
          const s2 = slots[j];
          if (!s2.startTime || !s2.endTime) continue;
          const s2Start = s2.startTime.hour() * 60 + s2.startTime.minute();
          const s2End = s2.endTime.hour() * 60 + s2.endTime.minute();

          if (Math.max(s1Start, s2Start) < Math.min(s1End, s2End)) {
            message.error(
              `Khung giờ học trên ${dayOfWeekFullMap[day]} bị trùng lặp (${s1.startTime.format('HH:mm')}-${s1.endTime.format('HH:mm')} và ${s2.startTime.format('HH:mm')}-${s2.endTime.format('HH:mm')}). Vui lòng kiểm tra lại.`,
            );
            return true;
          }
        }
      }
    }
    return false;
  };

  const handleSubmit = async () => {
    if (!selectedClassId) {
      message.error('Vui lòng chọn lớp học');
      return;
    }

    if (selectedDays.length === 0) {
      message.error('Vui lòng chọn ít nhất 1 ngày học trong tuần');
      return;
    }

    if (checkOverlap()) {
      return;
    }

    if (isRecurring && repeatUntilType === 'Occurrences') {
      if (!occurrences || occurrences < 1 || occurrences > 50) {
        message.error('Số buổi lặp lại phải từ 1 đến 50 buổi');
        return;
      }
    }

    if (isRecurring && repeatUntilType === 'UntilDate' && endDate) {
      if (endDate.diff(startDate, 'month') > 6) {
        message.error(
          'Ngày kết thúc lặp lại không vượt quá 6 tháng từ ngày bắt đầu',
        );
        return;
      }
    }

    const dailySchedules: CreateDailyScheduleDto[] = selectedDays.map(
      (day) => ({
        dayOfWeek: day,
        timeSlots: (timeSlotsByDay[day] || [])
          .filter(
            (s): s is TimeSlotItem & { startTime: Dayjs; endTime: Dayjs } =>
              Boolean(s.startTime && s.endTime),
          )
          .map((s) => ({
            startTime: s.startTime.format('HH:mm'),
            endTime: s.endTime.format('HH:mm'),
          })),
      }),
    );

    const payload: CreateScheduleInputDto = {
      classId: selectedClassId,
      isRecurring,
      startDate: startDate.startOf('day').toISOString(),
      location: location || null,
      meetingLink: meetingLink || null,
      dailySchedules,
    };

    if (isRecurring) {
      payload.repeatType = repeatUntilType;
      if (repeatUntilType === 'Occurrences') {
        payload.occurrences = occurrences;
      } else if (endDate) {
        payload.endDate = endDate.endOf('day').toISOString();
      }
    }

    try {
      await createMutation.mutateAsync(payload);
      message.success('Tạo lịch học thành công!');
      onClose();
    } catch (err: unknown) {
      message.error(
        getScheduleApiErrorMessage(
          err,
          'Không thể tạo lịch học. Vui lòng kiểm tra lại.',
        ),
      );
    }
  };

  // Summary note text calculation for recurring mode
  const recurringSummaryNote = useMemo(() => {
    if (!isRecurring) return '';
    const dayNames = selectedDays.map((d) => dayOfWeekMap[d]).join(', ');
    const countStr =
      repeatUntilType === 'Occurrences'
        ? `${occurrences} buổi`
        : `đến ngày ${endDate ? endDate.format('DD/MM/YYYY') : ''}`;
    return `Lịch sẽ lặp ${countStr} vào ${dayNames}, bắt đầu từ ${startDate.format('DD/MM/YYYY')}`;
  }, [
    isRecurring,
    selectedDays,
    repeatUntilType,
    occurrences,
    endDate,
    startDate,
  ]);

  if (!open) return null;

  return (
    <aside className="teacher-create-panel" aria-label="Panel Cài đặt lịch">
      <header className="teacher-create-panel__head">
        <h2>Cài đặt lịch</h2>
        <button
          type="button"
          className="teacher-create-panel__close"
          onClick={onClose}
          aria-label="Đóng panel"
        >
          <CloseOutlined />
        </button>
      </header>

      <div className="teacher-create-panel__body">
        {/* Class Selection Dropdown if multiple classes exist */}
        {classes.length > 1 && (
          <div className="teacher-create-panel__field">
            <label htmlFor="create-class-select">Lớp học</label>
            <Select
              id="create-class-select"
              value={selectedClassId}
              onChange={setSelectedClassId}
              className="teacher-create-panel__input"
            >
              {classes.map((cls) => (
                <Select.Option key={cls.classId} value={cls.classId}>
                  {cls.className}
                </Select.Option>
              ))}
            </Select>
          </div>
        )}

        {/* Day of Week Selector Pills (T2, T3, T4, T5, T6, T7, CN) */}
        <div className="teacher-create-panel__section">
          <label className="teacher-create-panel__label">
            Ngày học & khung giờ
          </label>
          <div className="teacher-create-panel__days">
            {[1, 2, 3, 4, 5, 6, 0].map((dayVal) => {
              const isSelected = selectedDays.includes(dayVal);
              return (
                <button
                  key={dayVal}
                  type="button"
                  className={`teacher-create-panel__day-pill${isSelected ? ' is-selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => toggleDaySelection(dayVal)}
                >
                  {dayOfWeekMap[dayVal]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mỗi ngày được chọn có một khung giờ độc lập. */}
        <div className="teacher-create-panel__selected-days">
          {[1, 2, 3, 4, 5, 6, 0]
            .filter((dayVal) => selectedDays.includes(dayVal))
            .map((dayVal) => (
              <div key={dayVal} className="teacher-create-panel__slots-box">
                <span className="teacher-create-panel__slots-day">
                  {dayOfWeekFullMap[dayVal]}
                </span>
                {(timeSlotsByDay[dayVal] || []).map((slot) => (
                  <div key={slot.id} className="teacher-create-panel__slot-row">
                    <TimePicker
                      value={slot.startTime}
                      placeholder="--:--"
                      format="HH:mm"
                      minuteStep={15}
                      onChange={(val) =>
                        updateTimeSlot(dayVal, slot.id, 'startTime', val)
                      }
                      className="teacher-create-panel__time-picker"
                    />
                    <span className="teacher-create-panel__arrow">→</span>
                    <TimePicker
                      value={slot.endTime}
                      placeholder="--:--"
                      format="HH:mm"
                      minuteStep={15}
                      onChange={(val) =>
                        updateTimeSlot(dayVal, slot.id, 'endTime', val)
                      }
                      className="teacher-create-panel__time-picker"
                    />
                    <button
                      type="button"
                      className="teacher-create-panel__remove-slot"
                      onClick={() => removeTimeSlot(dayVal, slot.id)}
                      aria-label="Xóa khung giờ"
                    >
                      <DeleteOutlined />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  className="teacher-create-panel__add-slot"
                  onClick={() => addTimeSlot(dayVal)}
                >
                  <PlusOutlined /> Thêm khung giờ
                </button>
              </div>
            ))}
        </div>

        {/* Repeat Mode Radio (Không lặp lại vs Lặp lại) */}
        <div className="teacher-create-panel__section">
          <label className="teacher-create-panel__label">Lặp lại</label>
          <Radio.Group
            value={isRecurring}
            onChange={(e) => setIsRecurring(e.target.value)}
            className="teacher-create-panel__radio-group"
          >
            <Radio value={false}>Không lặp lại</Radio>
            <Radio value={true}>Lặp lại</Radio>
          </Radio.Group>
        </div>

        {/* Dynamic Fields based on Recurring toggle */}
        {!isRecurring ? (
          /* NON-RECURRING FORM (Image 4) */
          <>
            <div className="teacher-create-panel__field">
              <label htmlFor="create-start-date">Ngày học</label>
              <DatePicker
                id="create-start-date"
                value={startDate}
                format="DD/MM/YYYY"
                disabledDate={(current) =>
                  current && current.isBefore(dayjs().startOf('day'))
                }
                onChange={(val) => val && setStartDate(val)}
                className="teacher-create-panel__input"
              />
            </div>
          </>
        ) : (
          /* RECURRING FORM (Image 3) */
          <>
            <div className="teacher-create-panel__field">
              <label htmlFor="create-start-date-recurring">Ngày bắt đầu</label>
              <DatePicker
                id="create-start-date-recurring"
                value={startDate}
                format="DD/MM/YYYY"
                disabledDate={(current) =>
                  current && current.isBefore(dayjs().startOf('day'))
                }
                onChange={(val) => val && setStartDate(val)}
                className="teacher-create-panel__input"
              />
            </div>

            <div className="teacher-create-panel__section">
              <label className="teacher-create-panel__label">Lặp đến</label>
              <Radio.Group
                value={repeatUntilType}
                onChange={(e) => setRepeatUntilType(e.target.value)}
                className="teacher-create-panel__radio-group"
              >
                <Radio value="Occurrences">Số buổi</Radio>
                <Radio value="UntilDate">Đến ngày</Radio>
              </Radio.Group>

              {repeatUntilType === 'Occurrences' ? (
                <div className="teacher-create-panel__occurrences-row">
                  <InputNumber
                    min={1}
                    max={50}
                    value={occurrences}
                    onChange={(val) => setOccurrences(val || 1)}
                    className="teacher-create-panel__number"
                  />
                  <span>buổi</span>
                </div>
              ) : (
                <DatePicker
                  value={endDate}
                  format="DD/MM/YYYY"
                  onChange={(val) => setEndDate(val)}
                  className="teacher-create-panel__input"
                  style={{ marginTop: '8px' }}
                />
              )}

              <p className="teacher-create-panel__note">
                {recurringSummaryNote}
              </p>
            </div>
          </>
        )}

        {/* Location & Meeting Link */}
        <div className="teacher-create-panel__field">
          <label htmlFor="create-location">Địa điểm</label>
          <Select
            id="create-location"
            value={location}
            onChange={setLocation}
            className="teacher-create-panel__input"
          >
            <Select.Option value="Phòng A">📍 Phòng A</Select.Option>
            <Select.Option value="Phòng 101">📍 Phòng 101</Select.Option>
            <Select.Option value="Phòng 202">📍 Phòng 202</Select.Option>
            <Select.Option value="Online">🟢 Online</Select.Option>
          </Select>
        </div>

        <div className="teacher-create-panel__field">
          <label htmlFor="create-meeting-link">Link buổi học (tùy chọn)</label>
          <Input
            id="create-meeting-link"
            value={meetingLink}
            placeholder="https://meet.google.com/..."
            onChange={(e) => setMeetingLink(e.target.value)}
            className="teacher-create-panel__input"
          />
        </div>
      </div>

      {/* Footer Buttons */}
      <footer className="teacher-create-panel__footer">
        <button
          type="button"
          className="teacher-create-panel__btn teacher-create-panel__btn--cancel"
          onClick={onClose}
        >
          Hủy
        </button>
        <button
          type="button"
          className="teacher-create-panel__btn teacher-create-panel__btn--submit"
          onClick={handleSubmit}
          disabled={createMutation.isPending}
        >
          {createMutation.isPending ? 'Đang tạo...' : 'Tạo'}
        </button>
      </footer>
    </aside>
  );
}
