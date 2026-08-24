import { DatePicker, TimePicker } from 'antd';
import { useEditSession } from '../../hooks/useEditSession';
import {
  SCHEDULE_WEEKDAYS,
  scheduleWeekdayFullLabels,
  scheduleWeekdayShortLabels,
} from '../../utils/scheduleWeekday.utils';

interface SingleSessionEditFieldsProps {
  editor: ReturnType<typeof useEditSession>;
}

export function SingleSessionEditFields({
  editor,
}: SingleSessionEditFieldsProps) {
  const weekday = editor.date!.day();

  return (
    <>
      <div className="teacher-create-panel__section">
        <label className="teacher-create-panel__label">
          Ngày học & khung giờ
        </label>
        <div className="teacher-create-panel__days">
          {SCHEDULE_WEEKDAYS.map((value) => (
            <button
              key={value}
              type="button"
              className={`teacher-create-panel__day-pill${weekday === value ? ' is-selected' : ''}`}
              aria-pressed={weekday === value}
              onClick={() => editor.setDateByWeekday(value)}
            >
              {scheduleWeekdayShortLabels[value]}
            </button>
          ))}
        </div>
        <p className="teacher-create-panel__note">
          Đã chọn: {scheduleWeekdayFullLabels[weekday]},{' '}
          {editor.date!.format('DD/MM/YYYY')}. Pill chỉ đổi thứ trong tuần của
          ngày này.
        </p>
      </div>

      <div className="teacher-create-panel__slots-box">
        <span className="teacher-create-panel__slots-day">
          {scheduleWeekdayFullLabels[weekday]}
        </span>
        <div className="teacher-create-panel__field">
          <label>Ngày học</label>
          <DatePicker
            value={editor.date}
            format="DD/MM/YYYY"
            disabledDate={editor.disabledDate}
            onChange={editor.setDate}
            className="teacher-create-panel__input"
          />
        </div>
        <div className="teacher-create-panel__slot-row">
          <TimePicker
            value={editor.startTime}
            format="HH:mm"
            minuteStep={15}
            disabledTime={editor.disabledStartTime}
            onChange={editor.syncEndTime}
            className="teacher-create-panel__time-picker"
          />
          <span className="teacher-create-panel__arrow">→</span>
          <TimePicker
            value={editor.endTime}
            format="HH:mm"
            minuteStep={15}
            disabledTime={editor.disabledEndTime}
            onChange={editor.setEndTime}
            className="teacher-create-panel__time-picker"
          />
        </div>
        <p className="teacher-create-panel__note">
          Hoặc chọn ngày và giờ mới trực tiếp trên lịch.
        </p>
        <p className="teacher-create-panel__note">
          Không thể chuyển lịch về thời điểm đã qua. Giờ kết thúc phải sau giờ
          bắt đầu.
        </p>
        <button
          type="button"
          className="teacher-create-panel__btn teacher-create-panel__btn--cancel edit-session-panel__reset"
          onClick={editor.resetToOriginalSession}
        >
          Khôi phục giờ gốc
        </button>
      </div>
    </>
  );
}
