import { describe, expect, it } from 'vitest'
import { planDateRange, sessionDayLabel } from '@/features/learning-path/utils/planMetrics'

describe('sessionDayLabel', () => {
  it('puts the n-th session of a week on the n-th chosen weekday', () => {
    // 09/11/2026 is a Monday.
    expect(sessionDayLabel('2026-11-09', 1, 0, [1, 3, 5])).toBe('T2 09/11')
    expect(sessionDayLabel('2026-11-09', 2, 1, [1, 3, 5])).toBe('T4 18/11')
    expect(sessionDayLabel('2026-11-09', 1, 2, [7, 3, 5])).toBe('CN 15/11')
  })

  it('has no weekday for sessions beyond the chosen days', () => {
    expect(sessionDayLabel('2026-11-09', 1, 3, [1, 3, 5])).toBe('Chưa có thứ')
  })
})

describe('planDateRange', () => {
  it('runs from the first study day of week 1 to the last study day of the last week', () => {
    // 09/11/2026 is a Monday; Thứ 3, Thứ 5, Thứ 7 over 4 weeks.
    expect(planDateRange('2026-11-09', 4, [2, 4, 6])).toEqual({ first: '10/11/2026', last: '05/12/2026' })
    expect(planDateRange('2026-11-09', 4, [6, 2, 4])).toEqual({ first: '10/11/2026', last: '05/12/2026' })
  })

  it('is empty when no study day is chosen', () => {
    expect(planDateRange('2026-11-09', 4, [])).toBeNull()
  })
})
