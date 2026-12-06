import { ClockCircleOutlined, EnvironmentOutlined } from '@ant-design/icons'
import type { ScheduleSessionDto } from '../../types/schedule.types'
import './upcoming-schedule-list.css'

const timeFormat = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' })

function weekdayShort(date: Date) {
  const day = date.getDay()
  return day === 0 ? 'CN' : `T${day + 1}`
}

/** Compact list of upcoming sessions: date badge, subject and place, time on the right. */
export function UpcomingScheduleList({
  sessions,
  fallbackTitle = 'Buổi học',
}: {
  sessions: readonly ScheduleSessionDto[]
  fallbackTitle?: string
}) {
  return (
    <ul className="upcoming-schedule">
      {sessions.map((session) => {
        const start = new Date(session.startDateTime)
        const end = new Date(session.endDateTime)
        const place = session.isOnline ? 'Trực tuyến' : session.locationDisplay || session.location
        return (
          <li key={session.sessionId} className="upcoming-schedule__item">
            <div className="upcoming-schedule__date" aria-label={start.toLocaleDateString('vi-VN')}>
              <span>{weekdayShort(start)}</span>
              <strong>{String(start.getDate()).padStart(2, '0')}</strong>
              <small>Th{start.getMonth() + 1}</small>
            </div>
            <div className="upcoming-schedule__body">
              <strong>{session.subjectName?.trim() || fallbackTitle}</strong>
              {place ? (
                <span><EnvironmentOutlined /> {place}</span>
              ) : null}
            </div>
            <span className="upcoming-schedule__time">
              <ClockCircleOutlined /> {timeFormat.format(start)}–{timeFormat.format(end)}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
