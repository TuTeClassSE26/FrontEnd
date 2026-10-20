import { useCreateScheduleFlow } from '@/features/schedules/hooks/useCreateScheduleFlow'
import { CloseOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import { DatePicker, Input, InputNumber, Radio, Select, TimePicker } from 'antd'
import dayjs from 'dayjs'
import type { CreateSchedulePanelProps } from '../../types/createSchedule.types'

export type { AddedGridCellEvent } from '../../types/createSchedule.types'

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
  const {
    dayOfWeekMap,
    dayOfWeekFullMap,
    selectedClassId,
    setSelectedClassId,
    selectedDays,
    timeSlotsByDay,
    isRecurring,
    setIsRecurring,
    startDate,
    setStartDate,
    repeatUntilType,
    setRepeatUntilType,
    occurrences,
    setOccurrences,
    endDate,
    setEndDate,
    locationMode,
    setLocationMode,
    location,
    setLocation,
    meetingLink,
    setMeetingLink,
    createMutation,
    toggleDaySelection,
    addTimeSlot,
    removeTimeSlot,
    updateTimeSlot,
    handleSubmit,
    recurringSummaryNote,
  } = useCreateScheduleFlow({
    open,
    onClose,
    classes,
    existingSessions,
    defaultClassId,
    defaultStartDate,
    initialDateIso,
    initialHour,
    addedGridCell,
    onDraftSessionsChange,
  })

  if (!open) return null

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
              const isSelected = selectedDays.includes(dayVal)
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
              )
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

        <div className="teacher-create-panel__field">
          <span id="create-location-mode">Hình thức</span>
          <Radio.Group
            aria-labelledby="create-location-mode"
            value={locationMode}
            onChange={(event) => setLocationMode(event.target.value)}
            className="teacher-create-panel__location-mode"
          >
            <Radio value="offline">Offline</Radio>
            <Radio value="online">Online</Radio>
          </Radio.Group>
        </div>

        {locationMode === 'offline' ? (
          <div className="teacher-create-panel__field">
            <label htmlFor="create-location">Địa điểm</label>
            <Input
              id="create-location"
              value={location}
              placeholder="Nhập địa điểm"
              onChange={(event) => setLocation(event.target.value)}
              className="teacher-create-panel__input"
              maxLength={255}
            />
          </div>
        ) : (
          <div className="teacher-create-panel__field">
            <label htmlFor="create-meeting-link">Link buổi học (tùy chọn)</label>
            <Input
              id="create-meeting-link"
              value={meetingLink}
              placeholder="https://meet.google.com/..."
              onChange={(event) => setMeetingLink(event.target.value)}
              className="teacher-create-panel__input"
              maxLength={500}
            />
          </div>
        )}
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
  )
}
