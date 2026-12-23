import { describe, expect, it } from 'vitest'
import { formatRemainingTime, getRemainingSeconds } from '../../../src/features/submissions/utils/attemptTime'

describe('attempt time', () => {
  it('calculates remaining seconds from an absolute expiry time', () => {
    expect(getRemainingSeconds('2026-08-26T10:01:05.000Z', Date.parse('2026-08-26T10:00:00.000Z'))).toBe(65)
  })

  it('never returns negative time and formats a clock', () => {
    expect(getRemainingSeconds('2026-08-26T09:00:00.000Z', Date.parse('2026-08-26T10:00:00.000Z'))).toBe(0)
    expect(formatRemainingTime(754)).toBe('00:12:34')
  })
})
