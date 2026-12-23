import { Alert, DatePicker, InputNumber, Radio, Spin, TimePicker } from 'antd';
import { useEditSession } from '../../hooks/useEditSession';
import {
  SCHEDULE_WEEKDAYS,
  scheduleWeekdayFullLabels,
  scheduleWeekdayShortLabels,
} from '../../utils/scheduleWeekday.utils';

interface RecurringSessionEditFieldsProps {
  editor: ReturnType<typeof useEditSession>;
}

export function RecurringSessionEditFields({
  editor,
}: RecurringSessionEditFieldsProps) {
  return (
    <>
      {editor.patternQuery.isLoading && (
        <div className="schedule-detail-modal__state">
          <Spin />
          <span>Đang tải lịch lặp hiện tại...</span>
        </div>
      )}
      {editor.patternQuery.isError && (
        <Alert
          type="error"
          showIcon
          message="Không thể tải lịch lặp. Vui lòng chọn “Chỉ buổi này” để sửa riêng buổi này."
        />
      )}

      <div className="teacher-create-panel__section">
        <label className="teacher-create-panel__label">
          Ngày học trong tuần
        </label>
        <div className="teacher-create-panel__days">
          {SCHEDULE_WEEKDAYS.map((value) => (
            <button
              key={value}
              type="button"
              className={`teacher-create-panel__day-pill${editor.selectedDays.includes(value) ? ' is-selected' : ''}`}
              aria-pressed={editor.selectedDays.includes(value)}
              onClick={() => editor.setSelectedDays(value)}
            >
              {scheduleWeekdayShortLabels[value]}
            </button>
          ))}
        </div>
      </div>

      <div className="teacher-create-panel__slots-box">
        <span className="teacher-create-panel__slots-day">Khung giờ</span>
        <div className="teacher-create-panel__slot-row">
          <TimePicker
            value={editor.seriesStartTime}
            format="HH:mm"
            minuteStep={15}
            disabledTime={editor.disabledSeriesStartTime}
            onChange={editor.syncSeriesEndTime}
            className="teacher-create-panel__time-picker"
          />
          <span className="teacher-create-panel__arrow">→</span>
          <TimePicker
            value={editor.seriesEndTime}
            format="HH:mm"
            minuteStep={15}
            disabledTime={editor.disabledSeriesEndTime}
            onChange={(value) => value && editor.setSeriesEndTime(value)}
            className="teacher-create-panel__time-picker"
          />
        </div>
        <p className="teacher-create-panel__note">
          Xem trước trên lịch:{' '}
          {SCHEDULE_WEEKDAYS.filter((day) =>
            editor.selectedDays.includes(day),
          )
            .map((day) => scheduleWeekdayFullLabels[day])
            .join(', ') ||
            scheduleWeekdayFullLabels[editor.startDayjs.day()]}
          , {editor.seriesStartTime.format('HH:mm')}–
          {editor.seriesEndTime.format('HH:mm')}.
        </p>
        {editor.sourceMoveTargetOnConvert && (
          <p className="teacher-create-panel__note">
            Buổi ngày {editor.startDayjs.format('DD/MM/YYYY')} sẽ được dời sang{' '}
            {scheduleWeekdayFullLabels[editor.sourceMoveTargetOnConvert.day()]},{' '}
            {editor.sourceMoveTargetOnConvert.format('DD/MM/YYYY')}.
          </p>
        )}
      </div>

      <div className="teacher-create-panel__section">
        <label className="teacher-create-panel__label">Kết thúc lặp lại</label>
        <Radio.Group
          value={
            editor.repeatUntilType === 'UntilDate'
              ? 'UntilDate'
              : 'AfterOccurrences'
          }
          onChange={(event) =>
            editor.setRepeatUntilType(
              event.target.value === 'UntilDate'
                ? 'UntilDate'
                : 'AfterOccurrences',
            )
          }
        >
          <Radio value="AfterOccurrences">Sau số buổi</Radio>
          <Radio value="UntilDate">Đến ngày</Radio>
        </Radio.Group>
        {editor.repeatUntilType === 'UntilDate' ? (
          <div className="teacher-create-panel__field">
            <label htmlFor="edit-series-end-date">Lặp đến</label>
            <DatePicker
              id="edit-series-end-date"
              value={editor.seriesEndDate}
              format="DD/MM/YYYY"
              onChange={editor.setSeriesEndDate}
            />
          </div>
        ) : (
          <div className="teacher-create-panel__field">
            <label htmlFor="edit-series-occurrences">
              {editor.isConvertingToRecurring ? 'Số buổi lặp' : 'Số buổi còn lại'}
            </label>
            <InputNumber
              id="edit-series-occurrences"
              min={1}
              max={50}
              value={editor.occurrences}
              onChange={(value) => editor.setOccurrences(Number(value ?? 1))}
            />
          </div>
        )}
        <p className="teacher-create-panel__note">{editor.repeatSummary}</p>
      </div>
    </>
  );
}
