import { useMemo, useState } from 'react';
import { CloseOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { DatePicker, Input, InputNumber, Radio, Select, TimePicker, message } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useCreateScheduleMutation } from '../hooks/useTeacherSchedules';
import type {
  CreateDailyScheduleDto,
  CreateScheduleInputDto,
  MyScheduleClassDto,
  ScheduleSessionDto,
} from '../types/schedule.types';

interface TimeSlotItem {
  id: string;
  startTime: Dayjs;
  endTime: Dayjs;
}

interface CreateSchedulePanelProps {
  open: boolean;
  onClose: () => void;
  classes: MyScheduleClassDto[];
  existingSessions?: ScheduleSessionDto[];
  defaultClassId?: string;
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

function getExistingSessionMinutes(session: ScheduleSessionDto) {
  const displayedTimes = session.timeDisplay?.match(/(\d{1,2}):(\d{2})\s*[-–—]\s*(\d{1,2}):(\d{2})/);
  if (displayedTimes) {
    return {
      start: Number(displayedTimes[1]) * 60 + Number(displayedTimes[2]),
      end: Number(displayedTimes[3]) * 60 + Number(displayedTimes[4]),
      label: `${displayedTimes[1].padStart(2, '0')}:${displayedTimes[2]}-${displayedTimes[3].padStart(2, '0')}:${displayedTimes[4]}`,
    };
  }

  const start = dayjs(session.startDateTime);
  const end = dayjs(session.endDateTime);
  return {
    start: start.hour() * 60 + start.minute(),
    end: end.hour() * 60 + end.minute(),
    label: `${start.format('HH:mm')}-${end.format('HH:mm')}`,
  };
}

function getExistingSessionDay(session: ScheduleSessionDto) {
  const datePart = session.startDateTime.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (datePart) {
    return dayjs(`${datePart[1]}-${datePart[2]}-${datePart[3]}T12:00:00`).day();
  }
  return dayjs(session.startDateTime).day();
}

export function CreateSchedulePanel({
  open,
  onClose,
  classes,
  existingSessions = [],
  defaultClassId,
}: CreateSchedulePanelProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    defaultClassId || classes[0]?.classId || ''
  );
  const [selectedDays, setSelectedDays] = useState<number[]>([dayjs().day()]); // Default today's day of week
  const [timeSlotsByDay, setTimeSlotsByDay] = useState<Record<number, TimeSlotItem[]>>({
    [dayjs().day()]: [
      {
        id: '1',
        startTime: dayjs('12:30', 'HH:mm'),
        endTime: dayjs('14:00', 'HH:mm'),
      },
      {
        id: '2',
        startTime: dayjs('17:30', 'HH:mm'),
        endTime: dayjs('20:00', 'HH:mm'),
      },
    ],
  });

  const [isRecurring, setIsRecurring] = useState<boolean>(false); // False = Không lặp lại (Image 4), True = Lặp lại (Image 3)
  const [startDate, setStartDate] = useState<Dayjs>(dayjs());
  const [repeatUntilType, setRepeatUntilType] = useState<'Occurrences' | 'UntilDate'>('Occurrences');
  const [occurrences, setOccurrences] = useState<number>(1);
  const [endDate, setEndDate] = useState<Dayjs | null>(dayjs().add(1, 'month'));
  const [location, setLocation] = useState<string>('Phòng A');
  const [meetingLink, setMeetingLink] = useState<string>('');

  const createMutation = useCreateScheduleMutation();

  const toggleDaySelection = (dayVal: number) => {
    const isRemoving = selectedDays.includes(dayVal);
    setSelectedDays((prev) =>
      isRemoving ? prev.filter((day) => day !== dayVal) : [...prev, dayVal]
    );
    setTimeSlotsByDay((prev) => {
      if (isRemoving) {
        const next = { ...prev };
        delete next[dayVal];
        return next;
      }
      return {
        ...prev,
        [dayVal]: [{
          id: `${dayVal}-${Date.now()}`,
          startTime: dayjs('12:30', 'HH:mm'),
          endTime: dayjs('14:00', 'HH:mm'),
        }],
      };
    });
  };

  const addTimeSlot = (dayVal: number) => {
    const currentSlots = timeSlotsByDay[dayVal] || [];
    const lastSlot = currentSlots[currentSlots.length - 1];
    let newStart = dayjs('14:30', 'HH:mm');
    let newEnd = dayjs('16:00', 'HH:mm');

    if (lastSlot) {
      newStart = lastSlot.endTime.add(30, 'minute');
      newEnd = newStart.add(90, 'minute');
    }

    const newSlot: TimeSlotItem = {
      id: String(Date.now()),
      startTime: newStart,
      endTime: newEnd,
    };

    const newStartMinutes = newSlot.startTime.hour() * 60 + newSlot.startTime.minute();
    const newEndMinutes = newSlot.endTime.hour() * 60 + newSlot.endTime.minute();
    const existingConflict = existingSessions.find((session) => {
      if (getExistingSessionDay(session) !== dayVal) return false;
      const existingTime = getExistingSessionMinutes(session);
      return Math.max(newStartMinutes, existingTime.start) < Math.min(newEndMinutes, existingTime.end);
    });

    if (existingConflict) {
      message.warning(
        `Không thể thêm khung ${newSlot.startTime.format('HH:mm')}-${newSlot.endTime.format('HH:mm')} vì trùng với lớp ${existingConflict.className} (${getExistingSessionMinutes(existingConflict).label}).`
      );
      return;
    }

    setTimeSlotsByDay((prev) => ({
      ...prev,
      [dayVal]: [...(prev[dayVal] || []), newSlot],
    }));
  };

  const removeTimeSlot = (dayVal: number, slotId: string) => {
    setTimeSlotsByDay((prev) => {
      const current = prev[dayVal] || [];
      if (current.length <= 1) {
        message.warning('Phải giữ lại ít nhất 1 khung giờ học');
        return prev;
      }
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
    value: Dayjs | null
  ) => {
    if (!value) return;
    setTimeSlotsByDay((prev) => {
      const current = prev[dayVal] || [];
      const currentSlot = current.find((slot) => slot.id === slotId);
      if (!currentSlot) return prev;

      const candidate = { ...currentSlot, [field]: value };
      const candidateStart = candidate.startTime.hour() * 60 + candidate.startTime.minute();
      const candidateEnd = candidate.endTime.hour() * 60 + candidate.endTime.minute();

      const existingConflict = existingSessions.find((session) => {
        if (getExistingSessionDay(session) !== dayVal) return false;
        const existingTime = getExistingSessionMinutes(session);
        return Math.max(candidateStart, existingTime.start) < Math.min(candidateEnd, existingTime.end);
      });

      if (existingConflict) {
        message.warning(
          `Khung giờ này trùng với lớp ${existingConflict.className} (${getExistingSessionMinutes(existingConflict).label}).`
        );
        return prev;
      }

      const draftConflict = current.find((slot) => {
        if (slot.id === slotId) return false;
        const slotStart = slot.startTime.hour() * 60 + slot.startTime.minute();
        const slotEnd = slot.endTime.hour() * 60 + slot.endTime.minute();
        return Math.max(candidateStart, slotStart) < Math.min(candidateEnd, slotEnd);
      });

      if (draftConflict) {
        message.warning(
          `Khung giờ này trùng với ${draftConflict.startTime.format('HH:mm')}-${draftConflict.endTime.format('HH:mm')} đã chọn trong ${dayOfWeekFullMap[dayVal]}.`
        );
        return prev;
      }

      return {
        ...prev,
        [dayVal]: current.map((slot) => (slot.id === slotId ? candidate : slot)),
      };
    });
  };

  // Overlap validation helper
  const checkOverlap = (): boolean => {
    for (const day of selectedDays) {
      const slots = timeSlotsByDay[day] || [];
      for (let i = 0; i < slots.length; i += 1) {
        const s1 = slots[i];
        const s1Start = s1.startTime.hour() * 60 + s1.startTime.minute();
        const s1End = s1.endTime.hour() * 60 + s1.endTime.minute();

        if (s1End <= s1Start) {
          message.error(`Khung giờ học trên ${dayOfWeekFullMap[day]} không hợp lệ (Giờ kết thúc phải sau giờ bắt đầu).`);
          return true;
        }

        const conflictingSession = existingSessions.find((session) => {
          const sessionStart = dayjs(session.startDateTime);
          const sessionEnd = dayjs(session.endDateTime);
          if (!sessionStart.isValid() || !sessionEnd.isValid() || getExistingSessionDay(session) !== day) {
            return false;
          }

          const existingTime = getExistingSessionMinutes(session);
          return Math.max(s1Start, existingTime.start) < Math.min(s1End, existingTime.end);
        });

        if (conflictingSession) {
          message.error(
            `${dayOfWeekFullMap[day]} ${s1.startTime.format('HH:mm')}-${s1.endTime.format('HH:mm')} trùng với lớp ${conflictingSession.className} (${getExistingSessionMinutes(conflictingSession).label}).`
          );
          return true;
        }

        for (let j = i + 1; j < slots.length; j += 1) {
          const s2 = slots[j];
          const s2Start = s2.startTime.hour() * 60 + s2.startTime.minute();
          const s2End = s2.endTime.hour() * 60 + s2.endTime.minute();

          if (Math.max(s1Start, s2Start) < Math.min(s1End, s2End)) {
            message.error(
              `Khung giờ học trên ${dayOfWeekFullMap[day]} bị trùng lặp (${s1.startTime.format('HH:mm')}-${s1.endTime.format('HH:mm')} và ${s2.startTime.format('HH:mm')}-${s2.endTime.format('HH:mm')}). Vui lòng kiểm tra lại.`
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
        message.error('Ngày kết thúc lặp lại không vượt quá 6 tháng từ ngày bắt đầu');
        return;
      }
    }

    const dailySchedules: CreateDailyScheduleDto[] = selectedDays.map((day) => ({
      dayOfWeek: day,
      timeSlots: (timeSlotsByDay[day] || []).map((s) => ({
        startTime: s.startTime.format('HH:mm'),
        endTime: s.endTime.format('HH:mm'),
      })),
    }));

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
    } catch (err: any) {
      const serverMsg = err?.response?.data?.message || 'Không thể tạo lịch học. Vui lòng kiểm tra trùng lịch.';
      message.error(serverMsg);
    }
  };

  // Summary note text calculation for recurring mode
  const recurringSummaryNote = useMemo(() => {
    if (!isRecurring) return '';
    const dayNames = selectedDays.map((d) => dayOfWeekMap[d]).join(', ');
    const countStr = repeatUntilType === 'Occurrences' ? `${occurrences} buổi` : `đến ngày ${endDate ? endDate.format('DD/MM/YYYY') : ''}`;
    return `Lịch sẽ lặp ${countStr} vào ${dayNames}, bắt đầu từ ${startDate.format('DD/MM/YYYY')}`;
  }, [isRecurring, selectedDays, repeatUntilType, occurrences, endDate, startDate]);

  if (!open) return null;

  return (
    <aside className="teacher-create-panel" aria-label="Panel Tạo lịch học">
      <header className="teacher-create-panel__head">
        <h2>Tạo lịch học</h2>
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
          <label className="teacher-create-panel__label">Ngày học & khung giờ</label>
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
              <span className="teacher-create-panel__slots-day">{dayOfWeekFullMap[dayVal]}</span>
              {(timeSlotsByDay[dayVal] || []).map((slot) => (
              <div key={slot.id} className="teacher-create-panel__slot-row">
              <TimePicker
                value={slot.startTime}
                format="HH:mm"
                minuteStep={15}
                onChange={(val) => updateTimeSlot(dayVal, slot.id, 'startTime', val)}
                className="teacher-create-panel__time-picker"
              />
              <span className="teacher-create-panel__arrow">→</span>
              <TimePicker
                value={slot.endTime}
                format="HH:mm"
                minuteStep={15}
                onChange={(val) => updateTimeSlot(dayVal, slot.id, 'endTime', val)}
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

              <p className="teacher-create-panel__note">{recurringSummaryNote}</p>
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
