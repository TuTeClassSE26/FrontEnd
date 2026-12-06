import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'
import {
  formatOverviewGradeLevel,
  getRemainingTeacherWeekRange,
  mapUpcomingOverviewSchedules,
} from '@/features/classes/utils/teacherOverviewPresentation'
import { selectUpcomingWeekSessions, type ScheduleSessionDto } from '@/features/schedules'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const session = (overrides: Partial<ScheduleSessionDto>): ScheduleSessionDto => ({
  sessionId: 'session',
  classId: 'class-1',
  className: '9A',
  subjectName: 'Toán',
  startDateTime: '2026-08-27T08:00:00.000Z',
  endDateTime: '2026-08-27T09:30:00.000Z',
  isOnline: false,
  status: 'Scheduled',
  ...overrides,
})

describe('teacher overview presentation', () => {
  it('uses the schedules public facade instead of feature internals', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/features/classes/hooks/useTeacherOverview.ts'), 'utf8')
    expect(source).toContain("from '@/features/schedules'")
    expect(source).not.toMatch(/@\/features\/schedules\//)
  })

  it('formats the class grade without inventing metadata', () => {
    expect(formatOverviewGradeLevel('Grade9')).toBe('Khối 9')
    expect(formatOverviewGradeLevel('University')).toBe('Đại học')
    expect(formatOverviewGradeLevel()).toBeNull()
  })

  it('uses the remaining part of the current Monday-Sunday week', () => {
    const range = getRemainingTeacherWeekRange(dayjs('2026-08-27T10:00:00+07:00'))
    expect(range.start).toBe(dayjs('2026-08-27T10:00:00+07:00').toISOString())
    expect(dayjs(range.end).day()).toBe(0)
  })

  it('keeps only future non-cancelled sessions of the selected class and sorts nearest first', () => {
    const result = mapUpcomingOverviewSchedules([
      session({ sessionId: 'later', startDateTime: '2026-08-27T10:00:00.000Z', endDateTime: '2026-08-27T11:00:00.000Z', isOnline: true }),
      session({ sessionId: 'other-class', classId: 'class-2', startDateTime: '2026-08-27T07:00:00.000Z' }),
      session({ sessionId: 'cancelled', status: 'Cancelled', startDateTime: '2026-08-27T07:30:00.000Z' }),
      session({ sessionId: 'past', startDateTime: '2026-08-26T08:00:00.000Z' }),
      session({ sessionId: 'nearest', startDateTime: '2026-08-27T07:00:00.000Z', endDateTime: '2026-08-27T08:00:00.000Z', locationDisplay: 'Phòng A' }),
    ], 'class-1', new Date('2026-08-27T06:00:00.000Z'))

    expect(result.map((item) => item.sessionId)).toEqual(['nearest', 'later'])
    expect(result[0].detail).toContain('Phòng A')
    expect(result[1].detail).toContain('Trực tuyến')
  })

  it('shows the rest of this week while it still has sessions', () => {
    const local = (value: string) => dayjs(value).toISOString()
    const result = selectUpcomingWeekSessions([
      session({ sessionId: 'this-week', startDateTime: local('2026-08-29T12:00:00'), endDateTime: local('2026-08-29T13:00:00') }),
      session({ sessionId: 'next-week', startDateTime: local('2026-09-01T12:00:00'), endDateTime: local('2026-09-01T13:00:00') }),
    ], 'class-1', new Date(local('2026-08-27T10:00:00')))

    expect(result.map((item) => item.sessionId)).toEqual(['this-week'])
  })

  it('moves on to the next week with sessions once this week has none left', () => {
    const local = (value: string) => dayjs(value).toISOString()
    const result = selectUpcomingWeekSessions([
      session({ sessionId: 'past', startDateTime: local('2026-08-29T12:00:00'), endDateTime: local('2026-08-29T13:00:00') }),
      session({ sessionId: 'tue', startDateTime: local('2026-09-01T12:00:00'), endDateTime: local('2026-09-01T13:00:00') }),
      session({ sessionId: 'thu', startDateTime: local('2026-09-03T12:00:00'), endDateTime: local('2026-09-03T13:00:00') }),
      session({ sessionId: 'week-after', startDateTime: local('2026-09-08T12:00:00'), endDateTime: local('2026-09-08T13:00:00') }),
    ], 'class-1', new Date(local('2026-08-30T10:00:00')))

    expect(result.map((item) => item.sessionId)).toEqual(['tue', 'thu'])
  })
})
