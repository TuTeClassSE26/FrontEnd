import { Alert, DatePicker, Input, Spin, TimePicker } from 'antd';
import { CloseOutlined } from '@ant-design/icons';
import { type Dayjs } from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { useUpdateSessionMutation } from '../../hooks/useTeacherSchedules';
import type {
  ScheduleSessionDetailDto,
  ScheduleSessionDto,
  UpdateSessionPayload,
} from '../../types/schedule.types';
import {
  combineLocalDateTimeToUtcIso,
  findOverlappingSession,
  formatOverlapError,
  parseUtcToScheduleDayjs,
} from '../../utils/sessionOverlap.utils';

interface EditSessionModalProps {
  open: boolean;
  session: ScheduleSessionDetailDto | null;
  existingSessions?: ScheduleSessionDto[];
  title?: string;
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
    response?: { data?: { code?: string; title?: string; errors?: Record<string, string[]> } };
    message?: string;
  };
  const data = err.response?.data;
  if (!data) return err.message ?? 'Có lỗi xảy ra. Vui lòng thử lại.';

  if (data.code === 'ValidationFailed' && data.errors) {
    const messages = Object.values(data.errors).flat();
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
    case 'Schedule.Session.InvalidStatus':
      return 'Chỉ có thể sửa buổi học ở trạng thái Đã lên lịch.';
    default:
      return data.title ?? 'Có lỗi xảy ra. Vui lòng thử lại.';
  }
}

export function EditSessionModal({
  open,
  session,
  existingSessions = [],
  title = 'Sửa một buổi',
  onClose,
  onSuccess,
}: EditSessionModalProps) {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [date, setDate] = useState<Dayjs | null>(null);
  const [startTime, setStartTime] = useState<Dayjs | null>(null);
  const [endTime, setEndTime] = useState<Dayjs | null>(null);
  const [location, setLocation] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const sessionId = session?.sessionId ?? '';
  const { mutate, isPending } = useUpdateSessionMutation(sessionId);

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

  useEffect(() => {
    if (!open || !session) return;
    setErrorMsg(null);
    setDate(startDayjs);
    setStartTime(startDayjs);
    setEndTime(endDayjs);
    setLocation(session.location ?? '');
    setMeetingLink(session.meetingLink ?? '');
  }, [endDayjs, open, session, startDayjs]);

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
    const nextEnd = nextStart.add(durationMinutes, 'minute');
    setStartTime(nextStart);
    setEndTime(nextEnd);
  }

  function setDateByWeekday(targetDay: number) {
    if (!date) return;
    const weekMonday = date.startOf('week').add(1, 'day');
    const nextDate = targetDay === 0 ? weekMonday.add(6, 'day') : weekMonday.add(targetDay - 1, 'day');
    setDate(nextDate.hour(date.hour()).minute(date.minute()).second(0).millisecond(0));
  }

  function handleSubmit() {
    if (!session || !date || !startTime || !endTime) {
      setErrorMsg('Vui lòng chọn đầy đủ ngày học và khung giờ.');
      return;
    }
    if (endTime.hour() * 60 + endTime.minute() <= startTime.hour() * 60 + startTime.minute()) {
      setErrorMsg('Thời gian kết thúc phải sau thời gian bắt đầu.');
      return;
    }
    if (!meetingLink.trim()) {
      // allow empty
    } else {
      try {
        // eslint-disable-next-line no-new
        new URL(meetingLink.trim());
      } catch {
        setErrorMsg('Link học online phải là URL hợp lệ (https://...)');
        return;
      }
    }

    const startDateTime = combineLocalDateTimeToUtcIso(date, startTime);
    const endDateTime = combineLocalDateTimeToUtcIso(date, endTime);

    const conflictingSession = findOverlappingSession(
      existingSessions,
      session.sessionId,
      startDateTime,
      endDateTime
    );
    if (conflictingSession) {
      setErrorMsg(formatOverlapError(conflictingSession));
      return;
    }

    setErrorMsg(null);

    const payload: UpdateSessionPayload = {
      startDateTime,
      endDateTime,
      location: location.trim() || null,
      meetingLink: meetingLink.trim() || null,
    };

    mutate(payload, {
      onSuccess: (updatedSession) => {
        onSuccess(parseUtcToScheduleDayjs(updatedSession.startDateTime));
      },
      onError: (error) => {
        setErrorMsg(getErrorMessage(error));
      },
    });
  }

  if (!open) return null;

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

        {!session || !date || !startTime || !endTime ? (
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
          disabled={isPending || !session}
        >
          {isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
        </button>
      </footer>
    </aside>
  );
}
