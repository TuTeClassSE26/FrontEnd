import { useState } from 'react'
import { WarningFilled } from '@ant-design/icons'
import { studyDayDate, weekdayName, type SessionSlot } from '../utils/planMetrics'
import { LearningPathModal } from './LearningPathModal'

interface Props {
  slot: SessionSlot
  /** Every session of the same week, to show which days are already taken. */
  slots: SessionSlot[]
  week: number
  start: string
  /** Days chosen in step 2, used only to hint which free days are outside that plan. */
  planned: number[]
  /** Duration chosen in step 2; a different value for one session is allowed but flagged. */
  defaultMinutes: number
  onSave: (weekday: number, duration: number) => void
  onAddTask: () => void
  onClose: () => void
}

const DAYS = [1, 2, 3, 4, 5, 6, 7]
const MIN_DURATION = 5
const MAX_DURATION = 240

/** Moves one session to another day of its week; days that already hold a session are coloured and locked. */
export function LearningPathSessionEditor({ slot, slots, week, start, planned, defaultMinutes, onSave, onAddTask, onClose }: Props) {
  const [day, setDay] = useState<number | undefined>(slot.weekday)
  const takenBy = new Map(slots.filter(item => item.key !== slot.key && item.weekday).map(item => [item.weekday, item]))
  const [duration, setDuration] = useState(String(slot.capacity))
  const minutes = Number(duration)
  const durationValid = duration.trim() !== '' && Number.isInteger(minutes) && minutes >= MIN_DURATION && minutes <= MAX_DURATION
  const dayChanged = day !== undefined && day !== slot.weekday
  const changed = dayChanged || (durationValid && minutes !== slot.capacity)
  const offPlan = durationValid && minutes !== defaultMinutes
  const overload = durationValid && slot.minutes > minutes

  return (
    <LearningPathModal
      title="Sửa buổi học"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="lp-m-btn" onClick={onAddTask}>
            + Thêm nhiệm vụ
          </button>
          <span className="lp-m-spacer" />
          <button type="button" className="lp-m-btn" onClick={onClose}>
            Hủy
          </button>
          <button
            type="button"
            className="lp-m-btn is-primary"
            disabled={day === undefined || !durationValid || (!changed && slot.weekday !== undefined)}
            onClick={() => day !== undefined && durationValid && onSave(day, minutes)}
          >
            Lưu thay đổi
          </button>
        </>
      }
    >
      <p className="lp-m-crumb">
        Tuần {week} <span aria-hidden="true">›</span> Buổi {slot.number} · {slot.title}
      </p>
      <fieldset className="lp-m-field lp-m-days">
        {/* <legend className="lp-m-label">Thứ trong tuần</legend> */}
        <div className="lp-m-day-row" role="radiogroup" aria-label="Thứ trong tuần">
          {DAYS.map(value => {
            const other = takenBy.get(value)
            const selected = day === value
            const state = selected ? 'is-current' : other ? 'is-taken' : planned.includes(value) ? 'is-free' : 'is-off'
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`${weekdayName(value)} ${studyDayDate(start, week, value)}${other ? `, đã có Buổi ${other.number}` : ''}`}
                title={other ? `Đã có Buổi ${other.number}` : planned.includes(value) ? undefined : 'Ngoài các thứ đã chọn ở bước 2'}
                disabled={!!other}
                className={`lp-m-day ${state}`}
                onClick={() => setDay(value)}
              >
                <b>{weekdayName(value)}</b>
                <small>{studyDayDate(start, week, value)}</small>
              </button>
            )
          })}
        </div>
        <ul className="lp-m-day-legend" aria-hidden="true">
          <li>
            <i className="is-current" /> Buổi này
          </li>
          <li>
            <i className="is-taken" /> Đã có buổi khác
          </li>
          <li>
            <i className="is-free" /> Còn trống
          </li>
        </ul>
      </fieldset>

      <label className="lp-m-field">
        <span className="lp-m-label">Thời lượng buổi (phút)</span>
        <input
          type="number"
          inputMode="numeric"
          aria-label="Thời lượng buổi học"
          min={MIN_DURATION}
          max={MAX_DURATION}
          step={5}
          value={duration}
          aria-invalid={!durationValid}
          onChange={event => setDuration(event.target.value)}
        />
      </label>
      {!durationValid && (
        <p className="lp-m-warn is-error" role="alert">
          <WarningFilled aria-hidden="true" /> Nhập số phút từ {MIN_DURATION} đến {MAX_DURATION}.
        </p>
      )}
      {offPlan && (
        <p className="lp-m-warn" role="status">
          <WarningFilled aria-hidden="true" /> Khác thời lượng {defaultMinutes} phút đã chọn ở bước 2 cho cả lộ trình.
        </p>
      )}
      {overload && (
        <p className="lp-m-warn" role="status">
          <WarningFilled aria-hidden="true" /> Nhiệm vụ của buổi cần {slot.minutes} phút, vượt thời lượng {minutes} phút.
        </p>
      )}
    </LearningPathModal>
  )
}
