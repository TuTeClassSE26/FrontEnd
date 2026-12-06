import { ArrowRightOutlined, CheckOutlined, ClockCircleOutlined, StopOutlined } from '@ant-design/icons'
import type { Dayjs } from 'dayjs'
import { Link } from 'react-router-dom'
import type { ScheduleSessionDto } from '@/features/schedules'
import { ROUTES } from '@/shared/constants/routes'
import type { TeacherDashboardData } from '../../hooks/useTeacherDashboard'
import { weekdayShort, type WeekSession, type WeekSessionState } from '../../utils/teacherDashboard.utils'
import { DashboardWidget } from './DashboardWidget'

const legend: { state: WeekSessionState; label: string }[] = [
  { state: 'done', label: 'Đã dạy' },
  { state: 'upcoming', label: 'Sắp tới' },
  { state: 'cancelled', label: 'Đã hủy' },
]

function place(session: ScheduleSessionDto) {
  if (session.isOnline) return 'Trực tuyến'
  return session.locationDisplay || session.location || 'Chưa có phòng'
}

function countdown(start: Dayjs, end: Dayjs, now: Dayjs) {
  if (!start.isAfter(now)) return now.isBefore(end) ? 'đang diễn ra' : ''
  const minutes = Math.ceil(start.diff(now, 'minute', true))
  if (minutes < 60) return `còn ${minutes} phút`
  const hours = Math.floor(minutes / 60)
  if (start.isSame(now, 'day')) return `còn ${hours} giờ${minutes % 60 ? ` ${minutes % 60} phút` : ''}`
  return ''
}

function StateTag({ item }: { item: WeekSession<ScheduleSessionDto> }) {
  if (item.state === 'done') return <span className="tdash-session__tag is-done"><CheckOutlined /> Đã dạy</span>
  if (item.state === 'cancelled') return <span className="tdash-session__tag is-cancelled"><StopOutlined /> Đã hủy</span>
  if (item.state === 'next') return <span className="tdash-session__tag is-next"><ClockCircleOutlined /> Buổi kế tiếp</span>
  return null
}

export function DashboardWeekSchedule({ dashboard }: { dashboard: TeacherDashboardData }) {
  const { calendar, week, now } = dashboard
  const total = week.reduce((sum, day) => sum + day.sessions.filter(item => item.state !== 'cancelled').length, 0)
  const first = week[0]?.date
  const last = week.at(-1)?.date

  return (
    <DashboardWidget
      className="tdash-week"
      title="Lịch dạy 7 ngày tới"
      subtitle={first && last ? `${first.format('DD/MM')} – ${last.format('DD/MM')} · ${total} buổi` : undefined}
      extra={(
        <>
          <ul className="tdash-legend" aria-label="Chú giải">
            {legend.map(item => <li key={item.state}><i className={`is-${item.state}`} />{item.label}</li>)}
          </ul>
          <Link className="tdash-link" to={ROUTES.teacherSchedules}>Mở lịch đầy đủ <ArrowRightOutlined /></Link>
        </>
      )}
      loading={calendar.isLoading}
      error={calendar.isError ? 'Không tải được lịch dạy' : null}
      onRetry={() => void calendar.refetch()}
    >
      <div className="tdash-week__grid">
        {week.map(day => (
          <div key={day.key} className={`tdash-day${day.isToday ? ' is-today' : ''}`}>
            <div className="tdash-day__head">
              <span>{day.isToday ? 'Hôm nay' : weekdayShort(day.date)} {day.date.format('DD/MM')}</span>
              {day.sessions.length > 0 ? <b>{day.sessions.length}</b> : null}
            </div>
            {day.sessions.length === 0 ? <p className="tdash-day__empty">Trống</p> : day.sessions.map(item => (
              <Link
                key={item.session.sessionId}
                to={ROUTES.teacherClassSchedules(item.session.classId)}
                className={`tdash-session is-${item.state}`}
                title={`${item.session.className} · ${item.start.format('HH:mm')}–${item.end.format('HH:mm')}`}
              >
                <strong>{item.session.className}</strong>
                <span>{item.start.format('HH:mm')}–{item.end.format('HH:mm')}</span>
                <span>{place(item.session)}{item.state === 'next' && countdown(item.start, item.end, now) ? ` · ${countdown(item.start, item.end, now)}` : ''}</span>
                <StateTag item={item} />
              </Link>
            ))}
          </div>
        ))}
      </div>
    </DashboardWidget>
  )
}
