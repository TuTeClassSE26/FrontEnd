import dayjs, { type Dayjs } from 'dayjs'
import type { ScheduleSessionDto } from '../types/schedule.types'

/** How far ahead an overview looks for the next week that has sessions. */
const UPCOMING_LOOKAHEAD_DAYS = 28

/** The calendar range an overview loads: from now until UPCOMING_LOOKAHEAD_DAYS ahead. */
export function getUpcomingScheduleRange(now: Dayjs = dayjs()) {
  return { start: now.toISOString(), end: now.add(UPCOMING_LOOKAHEAD_DAYS, 'day').endOf('day').toISOString() }
}

function startOfIsoWeek(value: Dayjs) {
  const daysSinceMonday = value.day() === 0 ? 6 : value.day() - 1
  return value.subtract(daysSinceMonday, 'day').startOf('day')
}

/**
 * Upcoming, non-cancelled sessions of one class in the current Monday–Sunday week; once that
 * week has none left, the sessions of the next week that has any.
 */
export function selectUpcomingWeekSessions(
  sessions: readonly ScheduleSessionDto[],
  classId: string,
  now: Date = new Date(),
): ScheduleSessionDto[] {
  const upcoming = sessions
    .filter((session) => session.classId === classId
      && session.status !== 'Cancelled'
      && new Date(session.startDateTime).getTime() >= now.getTime())
    .sort((left, right) => new Date(left.startDateTime).getTime() - new Date(right.startDateTime).getTime())
  if (upcoming.length === 0) return []

  const shownWeek = startOfIsoWeek(dayjs(upcoming[0].startDateTime))
  return upcoming.filter((session) => startOfIsoWeek(dayjs(session.startDateTime)).isSame(shownWeek))
}
