import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'
import { sessionStatsRange, startOfMondayWeek } from '@/features/classes/utils/sessionStatsRange'

describe('session stats range', () => {
  it('starts weeks on Monday and ends them exclusively the next Monday', () => {
    const sunday = dayjs('2026-11-29T15:00:00')
    expect(startOfMondayWeek(sunday).format('YYYY-MM-DD')).toBe('2026-11-23')
    const range = sessionStatsRange('week', sunday)
    expect(dayjs(range.start).format('YYYY-MM-DD HH:mm')).toBe('2026-11-23 00:00')
    expect(dayjs(range.end).format('YYYY-MM-DD HH:mm')).toBe('2026-11-30 00:00')
    expect(range.label).toBe('Tuần 23/11 – 29/11/2026')
  })

  it('covers the whole month, the whole year and an inclusive custom range', () => {
    const anchor = dayjs('2026-02-14T10:00:00')
    const month = sessionStatsRange('month', anchor)
    expect(dayjs(month.start).format('YYYY-MM-DD')).toBe('2026-02-01')
    expect(dayjs(month.end).format('YYYY-MM-DD')).toBe('2026-03-01')
    expect(month.label).toBe('Tháng 02/2026')

    const year = sessionStatsRange('year', anchor)
    expect(dayjs(year.start).format('YYYY-MM-DD')).toBe('2026-01-01')
    expect(dayjs(year.end).format('YYYY-MM-DD')).toBe('2027-01-01')

    const custom = sessionStatsRange('custom', anchor, [dayjs('2026-03-10'), dayjs('2026-03-05')])
    expect(dayjs(custom.start).format('YYYY-MM-DD')).toBe('2026-03-05')
    expect(dayjs(custom.end).format('YYYY-MM-DD')).toBe('2026-03-11')
    expect(custom.label).toBe('05/03/2026 – 10/03/2026')
  })
})
