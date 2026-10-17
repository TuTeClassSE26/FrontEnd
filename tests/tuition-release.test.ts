import { describe, expect, it } from 'vitest'
import {
  formatTuitionCountdown,
  tuitionIssueHint,
  tuitionOverviewFigures,
  tuitionReleaseChip,
} from '@/features/tuition/utils/tuitionPresentation'

const invoice = (overrides: Record<string, unknown>) => ({
  status: 'Draft',
  units: 0,
  amount: 0,
  unitAmount: 2000,
  feeType: 'PerSession',
  ...overrides,
})

describe('tuition overview figures', () => {
  it('shows the monthly amount as completed sessions times the session price', () => {
    expect(tuitionOverviewFigures('Monthly', 2000, [])).toEqual({
      amount: 0,
      caption: '0 buổi × 2.000đ · phát hành khi hết kỳ',
    })
    expect(tuitionOverviewFigures('Monthly', 2000, [invoice({ status: 'Draft', units: 5, amount: 10000, unitAmount: 2000 })])).toEqual({
      amount: 10000,
      caption: '5 buổi × 2.000đ · phát hành khi hết kỳ',
    })
  })

  it('grows per-session tuition with attended sessions and stays at zero before any session', () => {
    expect(tuitionOverviewFigures('PerSession', 2000, [])).toMatchObject({ amount: 0, caption: '0 buổi × 2.000đ' })
    expect(tuitionOverviewFigures('PerSession', 2000, [invoice({ status: 'Draft', units: 2, amount: 4000 })])).toMatchObject({
      amount: 4000,
      caption: '2 buổi × 2.000đ',
    })
  })
})

describe('tuition release chip', () => {
  const now = Date.parse('2026-10-15T00:00:00Z')

  it('counts down the nearest 48-hour review and switches to published when the hour has passed', () => {
    const review = invoice({ status: 'Review', reviewDeadline: '2026-10-16T02:30:00Z' })
    expect(tuitionReleaseChip([review], now)).toEqual({ kind: 'countdown', deadline: Date.parse('2026-10-16T02:30:00Z') })
    expect(formatTuitionCountdown(Date.parse('2026-10-16T02:30:00Z') - now)).toBe('26:30:00')
    expect(formatTuitionCountdown(90_000)).toBe('0:01:30')
    expect(tuitionReleaseChip([review], Date.parse('2026-10-16T02:30:00Z'))).toEqual({ kind: 'published' })
  })

  it('shows published on the overview card after an invoice is issued', () => {
    expect(tuitionReleaseChip([invoice({ status: 'Unpaid' })], now)).toEqual({ kind: 'published' })
    expect(tuitionReleaseChip([invoice({ status: 'Draft' })], now)).toBeNull()
  })
})

describe('tuition issue hint', () => {
  const now = Date.parse('2026-10-15T00:00:00Z')

  it('explains when a draft or review invoice becomes payable', () => {
    expect(tuitionIssueHint(invoice({ feeType: 'Monthly', status: 'Draft', periodEnd: '2026-10-31T17:00:00Z', cycleSessions: 0 }), now))
      .toBe('Chưa phát hành · hết kỳ 31/10/2026')
    expect(tuitionIssueHint(invoice({ status: 'Draft', units: 2, cycleSessions: 8 }), now))
      .toBe('Đang tính 2/8 buổi · phát hành sau khi đủ buổi và kiểm tra 48 giờ')
    expect(tuitionIssueHint(invoice({ status: 'Review', reviewDeadline: '2026-10-16T02:30:00Z' }), now))
      .toBe('Còn 26:30:00 · tự phát hành khi hết giờ')
    expect(tuitionIssueHint(invoice({ status: 'Unpaid', dueDate: '2026-10-23T00:00:00Z' }), now)).toContain('Đã phát hành · hạn')
  })
})
