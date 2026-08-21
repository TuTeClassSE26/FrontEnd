import {
  Alert,
  DatePicker,
  Input,
  Modal,
  Radio,
  Spin,
  TimePicker,
} from 'antd';
import { CloseOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import {
  useSchedulePattern,
  useUpdatePatternMutation,
  useUpdateSessionMutation,
} from '../../hooks/useTeacherSchedules';
import type {
  PatternRepeatType,
  ScheduleSessionDetailDto,
  UpdatePatternPayload,
  UpdateSessionPayload,
} from '../../types/schedule.types';
import {
  combineScheduleLocalDateTimeToUtcIso as combineLocalDateTimeToUtcIso,
  parseUtcToScheduleDayjs,
} from '../../utils/scheduleDateTime.utils';

interface EditSessionModalProps {
  open: boolean;
  session: ScheduleSessionDetailDto | null;
  onClose: () => void;
  onSuccess: (savedDate: Dayjs) => void;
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

const OVERLAP_ERROR_SUFFIX =
  ' Lịch trên calendar chưa thay đổi. Vui lòng chọn giờ khác.';

function getErrorMessage(error: unknown): string {
  if (!error || typeof error !== 'object') return 'Có lỗi xảy ra. Vui lòng thử lại.';
  const err = error as {
    response?: { data?: { code?: string; title?: string; detail?: string; errors?: Record<string, string[]> } };
    message?: string;
  };
  const data = err.response?.data;
  if (!data) return err.message ?? 'Có lỗi xảy ra. Vui lòng thử lại.';

  if (data.errors) {
    const messages = Object.values(data.errors).flat().filter(Boolean);
    if (messages.length > 0) return messages.join(' ');
  }

  switch (data.code) {
    case 'Schedule.Session.DurationMismatch':
      return 'Thời lượng buổi học không khớp với cài đặt lớp. Vui lòng chọn lại thời gian.';
    case 'Schedule.Session.OutsideTeachingWindow':
      return 'Thời gian không hợp lệ. Vui lòng chọn lại.';
    case 'Schedule.Session.InvalidTimeRange':
      return 'Thời gian kết thúc phải sau thời gian bắt đầu.';
    case 'Schedule.Session.Overlap':
      return `Giáo viên đã có buổi học khác trong khoảng thời gian này.${OVERLAP_ERROR_SUFFIX}`;
    case 'Schedule.Session.SequenceLocked':
      return 'Không thể đổi lịch vì trong khoảng di chuyển có buổi đã hoàn thành.';
    case 'Schedule.Session.InvalidStatus':
      return 'Chỉ có thể sửa buổi học ở trạng thái Đã lên lịch.';
    case 'Schedule.Session.AlreadyRecurring':
      return 'Buổi học này đã thuộc lịch lặp.';
    case 'ValidationFailed':
      return data.title ?? 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.';
    default:
      return data.detail ?? data.title ?? 'Có lỗi xảy ra. Vui lòng thử lại.';
  }
}

function parseDateOnly(value: string | null | undefined, fallback: Dayjs): Dayjs {
  if (!value) return fallback;
  const isoDate = value.slice(0, 10);
  const parsed = dayjs(isoDate, 'YYYY-MM-DD', true);
  return parsed.isValid() ? parsed : fallback;
}

export function EditSessionModal({
  open,
  session,
  onClose,
  onSuccess,
}: EditSessionModalProps) {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRecurring, setIsRecurring] = useState(false);

  // Single-session fields
  const [date, setDate] = useState<Dayjs | null>(null);
  const [startTime, setStartTime] = useState<Dayjs | null>(null);
  const [endTime, setEndTime] = useState<Dayjs | null>(null);
  const [location, setLocation] = useState('');
  const [meetingLink, setMeetingLink] = useState('');

  // Series fields
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [seriesStartDate, setSeriesStartDate] = useState<Dayjs>(dayjs());
  const [seriesStartTime, setSeriesStartTime] = useState<Dayjs>(dayjs('19:00', 'HH:mm'));
  const [seriesEndTime, setSeriesEndTime] = useState<Dayjs>(dayjs('20:30', 'HH:mm'));
  const [repeatUntilType, setRepeatUntilType] = useState<
    Extract<PatternRepeatType, 'Occurrences' | 'AfterOccurrences' | 'UntilDate'>
  >('Occurrences');
  const [occurrences, setOccurrences] = useState(4);
  const [seriesEndDate, setSeriesEndDate] = useState<Dayjs | null>(dayjs().add(1, 'month'));

  const sessionId = session?.sessionId ?? '';
  const patternId = session?.patternId ?? null;

  const updateSessionMutation = useUpdateSessionMutation(sessionId);
  const updatePatternMutation = useUpdatePatternMutation(patternId ?? '');
  const patternQuery = useSchedulePattern(patternId, open && Boolean(patternId));

  const startDayjs = useMemo(
    () => parseUtcToScheduleDayjs(session?.startDateTime),
    [session?.startDateTime]
  );
  const endDayjs = useMemo(
    () => parseUtcToScheduleDayjs(session?.endDateTime),
    [session?.endDateTime]
  );
  const durationMinutes = useMemo(
    () =>
      session?.sessionDurationMinutes ??
      Math.max(15, endDayjs.diff(startDayjs, 'minute')),
    [endDayjs, session?.sessionDurationMinutes, startDayjs]
  );

  const isPending =
    updateSessionMutation.isPending ||
    updatePatternMutation.isPending;

  useEffect(() => {
    if (!open || !session) return;
    setErrorMsg(null);
    setIsRecurring(false);
    setDate(startDayjs);
    setStartTime(startDayjs);
    setEndTime(endDayjs);
    setLocation(session.location ?? '');
    setMeetingLink(session.meetingLink ?? '');
    setSelectedDays([startDayjs.day()]);
    setSeriesStartDate(startDayjs.startOf('day'));
    setSeriesStartTime(startDayjs);
    setSeriesEndTime(endDayjs);
    setRepeatUntilType('Occurrences');
    setOccurrences(4);
    setSeriesEndDate(startDayjs.add(1, 'month'));
  }, [endDayjs, open, session, startDayjs]);

  useEffect(() => {
    if (!open || !patternId || !patternQuery.data) return;
    const pattern = patternQuery.data;
    setSeriesStartDate(parseDateOnly(pattern.startDate, startDayjs));
    if (pattern.repeatType === 'UntilDate') {
      setRepeatUntilType('UntilDate');
      setSeriesEndDate(parseDateOnly(pattern.endDate, startDayjs.add(1, 'month')));
    } else {
      setRepeatUntilType(
        pattern.repeatType === 'AfterOccurrences' ? 'AfterOccurrences' : 'Occurrences'
      );
      setOccurrences(pattern.occurrences && pattern.occurrences > 0 ? pattern.occurrences : 4);
    }
  }, [open, patternId, patternQuery.data, startDayjs]);

  function resetToOriginalSession() {
    if (!session) return;
    setErrorMsg(null);
    setDate(startDayjs);
    setStartTime(startDayjs);
    setEndTime(endDayjs);
    setLocation(session.location ?? '');
    setMeetingLink(session.meetingLink ?? '');
  }

  function syncEndTime(nextStart: Dayjs | null) {
    if (!nextStart) return;
    setStartTime(nextStart);
    setEndTime(nextStart.add(durationMinutes, 'minute'));
  }

  function syncSeriesEndTime(nextStart: Dayjs | null) {
    if (!nextStart) return;
    setSeriesStartTime(nextStart);
    setSeriesEndTime(nextStart.add(durationMinutes, 'minute'));
  }

  function setDateByWeekday(targetDay: number) {
    if (!date) return;
    const weekMonday = date.startOf('week').add(1, 'day');
    const nextDate = targetDay === 0 ? weekMonday.add(6, 'day') : weekMonday.add(targetDay - 1, 'day');
    setDate(nextDate.hour(date.hour()).minute(date.minute()).second(0).millisecond(0));
  }

  function selectSeriesDay(dayVal: number) {
    setSelectedDays([dayVal]);
  }

  function enableRecurringEdit() {
    if (!date || !startTime || !endTime) return;
    setErrorMsg(null);
    setSelectedDays([date.day()]);
    setSeriesStartTime(startTime);
    setSeriesEndTime(endTime);
    setIsRecurring(true);
  }

  function validateMeetingLink(value: string): boolean {
    if (!value.trim()) return true;
    try {
      // eslint-disable-next-line no-new
      new URL(value.trim());
      return true;
    } catch {
      setErrorMsg('Link học online phải là URL hợp lệ (https://...)');
      return false;
    }
  }

  function buildSeriesPayload(): UpdatePatternPayload | null {
    if (!patternId || !patternQuery.data) {
      setErrorMsg('Không thể tải rule lặp hiện tại. Bạn vẫn có thể chọn “Không lặp lại” để sửa riêng buổi này.');
      return null;
    }
    if (selectedDays.length !== 1) {
      setErrorMsg('Vui lòng chọn 1 ngày học trong tuần.');
      return null;
    }
    if (
      seriesEndTime.hour() * 60 + seriesEndTime.minute() <=
      seriesStartTime.hour() * 60 + seriesStartTime.minute()
    ) {
      setErrorMsg('Thời gian kết thúc phải sau thời gian bắt đầu.');
      return null;
    }
    if (!validateMeetingLink(meetingLink)) return null;

    if (repeatUntilType === 'Occurrences' || repeatUntilType === 'AfterOccurrences') {
      if (!occurrences || occurrences < 1 || occurrences > 50) {
        setErrorMsg('Số buổi lặp lại phải từ 1 đến 50 buổi.');
        return null;
      }
    } else if (!seriesEndDate) {
      setErrorMsg('Vui lòng chọn ngày kết thúc lịch lặp.');
      return null;
    } else if (seriesEndDate.diff(seriesStartDate, 'month') > 6) {
      setErrorMsg('Ngày kết thúc lặp lại không vượt quá 6 tháng từ ngày bắt đầu.');
      return null;
    }

    const daysOfWeek = selectedDays.slice().sort((a, b) => a - b);

    return {
      daysOfWeek,
      startTime: seriesStartTime.format('HH:mm'),
      endTime: seriesEndTime.format('HH:mm'),
      repeatType: repeatUntilType,
      occurrences: repeatUntilType !== 'UntilDate' ? occurrences : null,
      endDate: repeatUntilType === 'UntilDate' && seriesEndDate
        ? seriesEndDate.format('YYYY-MM-DD')
        : null,
      location: location.trim() || null,
      meetingLink: meetingLink.trim() || null,
      startDate: seriesStartDate.format('YYYY-MM-DD'),
      effectiveFrom: startDayjs.format('YYYY-MM-DD'),
    };
  }

  function submitSingleSession() {
    if (!session || !date || !startTime || !endTime) {
      setErrorMsg('Vui lòng chọn đầy đủ ngày học và khung giờ.');
      return;
    }
    if (endTime.hour() * 60 + endTime.minute() <= startTime.hour() * 60 + startTime.minute()) {
      setErrorMsg('Thời gian kết thúc phải sau thời gian bắt đầu.');
      return;
    }
    if (!validateMeetingLink(meetingLink)) return;

    const startDateTime = combineLocalDateTimeToUtcIso(date, startTime);
    const endDateTime = combineLocalDateTimeToUtcIso(date, endTime);

    setErrorMsg(null);
    const payload: UpdateSessionPayload = {
      startDateTime,
      endDateTime,
      location: location.trim() || null,
      meetingLink: meetingLink.trim() || null,
    };

    void updateSessionMutation
      .mutateAsync(payload)
      .then(() => {
        onSuccess(date);
      })
      .catch((error: unknown) => {
        setErrorMsg(getErrorMessage(error));
      });
  }

  function submitRecurring() {
    const payload = buildSeriesPayload();
    if (!payload || !session) return;

    setErrorMsg(null);

    // Anchor calendar week to the session being edited, not seriesStartDate
    // (pattern start can jump the visible week while the grid still has stale data).
    const anchorDate = startDayjs;

    void updatePatternMutation
      .mutateAsync(payload)
      .then(() => {
        onSuccess(anchorDate);
      })
      .catch((error: unknown) => {
        setErrorMsg(getErrorMessage(error));
      });
  }

  function handleSubmit() {
    if (!session) return;

    if (!isRecurring) {
      if (date && !date.isSame(startDayjs, 'day')) {
        Modal.confirm({
          title: 'Xác nhận đổi ngày học',
          content:
            'Khi đổi ngày, thời gian của các buổi nằm giữa có thể được sắp xếp lại để giữ đúng thứ tự nội dung của lớp. Bạn có chắc muốn tiếp tục?',
          okText: 'Xác nhận lưu',
          cancelText: 'Hủy',
          onOk: () => {
            submitSingleSession();
          },
        });
        return;
      }
      submitSingleSession();
      return;
    }

    // Validate form before confirm. BE owns overlap and sequence reconciliation.
    const payload = buildSeriesPayload();
    if (!payload) return;

    setErrorMsg(null);

    Modal.confirm({
      title: 'Xác nhận sửa lịch lặp',
      content:
        'Thay đổi sẽ áp dụng cho buổi đang chọn và các buổi chưa học phía sau. Các buổi trước đó và buổi đã có dữ liệu học tập sẽ được giữ nguyên. Bạn có chắc muốn tiếp tục?',
      okText: 'Xác nhận lưu',
      cancelText: 'Hủy',
      onOk: () => {
        submitRecurring();
      },
    });
  }

  if (!open) return null;

  const title = isRecurring ? 'Sửa lịch lặp' : 'Sửa một buổi';
  const isLoadingSession = !session || !date || !startTime || !endTime;
  const isPatternUnavailable =
    isRecurring && Boolean(patternId) && (patternQuery.isLoading || !patternQuery.data);

  return (
    <aside className="teacher-create-panel edit-session-panel" aria-label={title}>
      <header className="teacher-create-panel__head">
        <h2>{title}</h2>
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
        {errorMsg && (
          <Alert
            type="error"
            message={errorMsg}
            showIcon
            closable
            onClose={() => setErrorMsg(null)}
            className="edit-session-modal__error"
          />
        )}

        {isLoadingSession ? (
          <div className="schedule-detail-modal__state">
            <Spin />
            <span>Đang tải thông tin buổi học...</span>
          </div>
        ) : (
          <>
            <div className="teacher-create-panel__field">
              <label>Lớp học</label>
              <Input value={session.className} disabled className="teacher-create-panel__input" />
            </div>

            {patternId && (
              <div className="teacher-create-panel__section">
                <label className="teacher-create-panel__label">Lặp lại</label>
                <Radio.Group
                  value={isRecurring}
                  onChange={(event) => {
                    if (event.target.value) {
                      enableRecurringEdit();
                    } else {
                      setErrorMsg(null);
                      setIsRecurring(false);
                    }
                  }}
                  className="teacher-create-panel__radio-group"
                >
                  <Radio value={false}>Không lặp lại</Radio>
                  <Radio value={true}>Lặp lại</Radio>
                </Radio.Group>
              </div>
            )}

            {!isRecurring ? (
              <>
                <div className="teacher-create-panel__section">
                  <label className="teacher-create-panel__label">Ngày học & khung giờ</label>
                  <div className="teacher-create-panel__days">
                    {[1, 2, 3, 4, 5, 6, 0].map((dayVal) => {
                      const isSelected = date.day() === dayVal;
                      return (
                        <button
                          key={dayVal}
                          type="button"
                          className={`teacher-create-panel__day-pill${isSelected ? ' is-selected' : ''}`}
                          aria-pressed={isSelected}
                          onClick={() => setDateByWeekday(dayVal)}
                        >
                          {dayOfWeekMap[dayVal]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="teacher-create-panel__slots-box">
                  <span className="teacher-create-panel__slots-day">{dayOfWeekFullMap[date.day()]}</span>
                  <div className="teacher-create-panel__field">
                    <label htmlFor="edit-session-date">Ngày học</label>
                    <DatePicker
                      id="edit-session-date"
                      value={date}
                      format="DD/MM/YYYY"
                      onChange={(value) => value && setDate(value)}
                      className="teacher-create-panel__input"
                    />
                  </div>
                  <div className="teacher-create-panel__slot-row">
                    <TimePicker
                      value={startTime}
                      format="HH:mm"
                      minuteStep={15}
                      onChange={(value) => syncEndTime(value)}
                      className="teacher-create-panel__time-picker"
                    />
                    <span className="teacher-create-panel__arrow">→</span>
                    <TimePicker
                      value={endTime}
                      format="HH:mm"
                      minuteStep={15}
                      onChange={setEndTime}
                      className="teacher-create-panel__time-picker"
                    />
                  </div>
                  <p className="teacher-create-panel__note">
                    Mặc định tự điền giờ kết thúc theo thời lượng {durationMinutes} phút của lớp. Bạn vẫn có thể chỉnh tay giờ kết thúc.
                  </p>
                  <button
                    type="button"
                    className="teacher-create-panel__btn teacher-create-panel__btn--cancel edit-session-panel__reset"
                    onClick={resetToOriginalSession}
                  >
                    Khôi phục giờ gốc
                  </button>
                </div>
              </>
            ) : (
              <>
                {patternQuery.isLoading && (
                  <div className="schedule-detail-modal__state">
                    <Spin />
                    <span>Đang tải rule lặp hiện tại...</span>
                  </div>
                )}
                {patternQuery.isError && (
                  <Alert
                    type="error"
                    showIcon
                    message="Không thể tải rule lặp. Vui lòng chọn “Không lặp lại” để sửa riêng buổi này."
                  />
                )}
                <div className="teacher-create-panel__section">
                  <label className="teacher-create-panel__label">Ngày học trong tuần</label>
                  <div className="teacher-create-panel__days">
                    {[1, 2, 3, 4, 5, 6, 0].map((dayVal) => {
                      const isSelected = selectedDays.includes(dayVal);
                      return (
                        <button
                          key={dayVal}
                          type="button"
                          className={`teacher-create-panel__day-pill${isSelected ? ' is-selected' : ''}`}
                          aria-pressed={isSelected}
                          onClick={() => selectSeriesDay(dayVal)}
                        >
                          {dayOfWeekMap[dayVal]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="teacher-create-panel__slots-box">
                  <span className="teacher-create-panel__slots-day">Khung giờ</span>
                  <div className="teacher-create-panel__slot-row">
                    <TimePicker
                      value={seriesStartTime}
                      format="HH:mm"
                      minuteStep={15}
                      onChange={(value) => syncSeriesEndTime(value)}
                      className="teacher-create-panel__time-picker"
                    />
                    <span className="teacher-create-panel__arrow">→</span>
                    <TimePicker
                      value={seriesEndTime}
                      format="HH:mm"
                      minuteStep={15}
                      onChange={(value) => value && setSeriesEndTime(value)}
                      className="teacher-create-panel__time-picker"
                    />
                  </div>
                </div>

              </>
            )}

            <div className="teacher-create-panel__field">
              <label htmlFor="edit-location">Địa điểm</label>
              <Input
                id="edit-location"
                value={location}
                placeholder="Phòng học, địa chỉ... (tuỳ chọn)"
                onChange={(event) => setLocation(event.target.value)}
                className="teacher-create-panel__input"
              />
            </div>

            <div className="teacher-create-panel__field">
              <label htmlFor="edit-meeting-link">Link buổi học (tùy chọn)</label>
              <Input
                id="edit-meeting-link"
                value={meetingLink}
                placeholder="https://meet.google.com/..."
                onChange={(event) => setMeetingLink(event.target.value)}
                className="teacher-create-panel__input"
              />
            </div>
          </>
        )}
      </div>

      <footer className="teacher-create-panel__footer">
        <button
          type="button"
          className="teacher-create-panel__btn teacher-create-panel__btn--cancel"
          onClick={onClose}
        >
          Đóng
        </button>
        <button
          type="button"
          className="teacher-create-panel__btn teacher-create-panel__btn--submit"
          onClick={handleSubmit}
          disabled={isPending || isLoadingSession || isPatternUnavailable}
        >
          {isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
        </button>
      </footer>
    </aside>
  );
}
