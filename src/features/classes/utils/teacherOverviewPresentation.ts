import dayjs, { type Dayjs } from 'dayjs'
import type { ScheduleSessionDto } from '@/features/schedules'
import type { TeacherOverviewScheduleItem } from '../types/classOverview.types'

export function formatOverviewGradeLevel(value?: string) {
  const grade = value?.match(/^Grade(\d+)$/)?.[1]
  if (grade) return `Khối ${grade}`
  if (value === 'University') return 'Đại học'
  if (value === 'College') return 'Cao đẳng'
  return value === 'Other' ? 'Khối khác' : null
}

export function getRemainingTeacherWeekRange(now: Dayjs = dayjs()) {
  const daysSinceMonday = now.day() === 0 ? 6 : now.day() - 1
  const sunday = now.subtract(daysSinceMonday, 'day').add(6, 'day').endOf('day')
  return { start: now.toISOString(), end: sunday.toISOString() }
}

export function getTaughtSessionsRange(now: Dayjs = dayjs()) {
  const daysSinceMonday = now.day() === 0 ? 6 : now.day() - 1
  const thisMonday = now.subtract(daysSinceMonday, 'day').startOf('day')
  return { start: thisMonday.subtract(4, 'week').toISOString(), end: now.toISOString() }
}

function toOverviewScheduleItem(session: ScheduleSessionDto): TeacherOverviewScheduleItem {
  const start = new Date(session.startDateTime)
  const end = new Date(session.endDateTime)
  const weekday = new Intl.DateTimeFormat('vi-VN', { weekday: 'long' }).format(start)
  const time = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' })
  const place = session.isOnline ? 'Trực tuyến' : session.locationDisplay || session.location
  return {
    sessionId: session.sessionId,
    day: new Intl.DateTimeFormat('vi-VN', { day: '2-digit' }).format(start),
    weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1),
    title: session.subjectName?.trim() || 'Buổi học',
    detail: `${time.format(start)}–${time.format(end)}${place ? ` · ${place}` : ''}`,
  }
}

export function mapTaughtClassSessions(
  sessions: readonly ScheduleSessionDto[],
  classId: string,
  now: Date = new Date(),
) {
  const nowTime = now.getTime()
  return sessions
    .filter((session) => session.classId === classId
      && session.status !== 'Cancelled'
      && new Date(session.startDateTime).getTime() <= nowTime)
    .sort((left, right) => new Date(right.startDateTime).getTime() - new Date(left.startDateTime).getTime())
    .map((session) => ({
      ...toOverviewScheduleItem(session),
      startDateTime: session.startDateTime,
    }))
}

export function mapClassWeekSessions(sessions: readonly ScheduleSessionDto[], classId: string) {
  return sessions
    .filter((session) => session.classId === classId && session.status !== 'Cancelled')
    .sort((left, right) => new Date(left.startDateTime).getTime() - new Date(right.startDateTime).getTime())
    .map((session) => ({
      ...toOverviewScheduleItem(session),
      startDateTime: session.startDateTime,
    }))
}

export function mapUpcomingOverviewSchedules(
  sessions: readonly ScheduleSessionDto[],
  classId: string,
  now: Date = new Date(),
) {
  const nowTime = now.getTime()
  return sessions
    .filter((session) => session.classId === classId
      && session.status !== 'Cancelled'
      && new Date(session.startDateTime).getTime() >= nowTime)
    .sort((left, right) => new Date(left.startDateTime).getTime() - new Date(right.startDateTime).getTime())
    .map(toOverviewScheduleItem)
}
