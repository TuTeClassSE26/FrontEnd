import { describe, expect, it } from 'vitest'
import {
  buildTuitionPeriodFilterOptions,
  formatTuitionCountdown,
  periodLabel,
  tuitionIssueHint,
  tuitionOverviewFigures,
  tuitionPeriodInfo,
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
  it('keeps a published term on the overview until the 7-day due date, then shows the next provisional term', () => {
    const now = Date.parse('2026-10-15T00:00:00Z')
    const published = invoice({
      status: 'Unpaid', periodNumber: 1, units: 8, amount: 16000, cycleSessions: 8,
      dueDate: '2026-10-22T00:00:00Z', periodStart: '2026-10-01T01:00:00Z', periodEnd: '2026-10-08T02:00:00Z',
    })
    const next = invoice({
      status: 'Draft', periodNumber: 2, units: 1, amount: 2000, cycleSessions: 8,
      periodStart: '2026-10-09T01:00:00Z', periodEnd: '2026-10-09T02:00:00Z',
    })
    expect(tuitionOverviewFigures('PerSession', 2000, [published, next], 8, now)).toMatchObject({
      amount: 16000,
      caption: '8/8 buổi',
    })
    expect(tuitionOverviewFigures('PerSession', 2000, [published, next], 8, now).term).toContain('Kỳ 1')
    expect(tuitionReleaseChip('PerSession', [published, next], now)).toEqual({ kind: 'published' })
    const afterDue = Date.parse('2026-10-22T00:00:00Z')
    expect(tuitionOverviewFigures('PerSession', 2000, [published, next], 8, afterDue)).toMatchObject({
      amount: 2000,
      caption: '1/8 buổi',
    })
    expect(tuitionReleaseChip('PerSession', [published, next], afterDue)).toEqual({ kind: 'provisional' })
  })

  it('shows the configured monthly period and its full total before any session is billed', () => {
    const now = Date.parse('2026-10-15T00:00:00Z')
    expect(tuitionOverviewFigures('Monthly', 2000, [], 1, now, {
      periodStart: '2026-10-01',
      periodEnd: '2026-10-31',
      scheduledSessions: 5,
    })).toEqual({
      amount: 10000,
      caption: '5 buổi trong kỳ',
      units: 5,
      cycle: 0,
      term: 'Kỳ 1 · 01/10/2026 – 31/10/2026',
    })
    expect(tuitionReleaseChip('Monthly', [], now)).toEqual({ kind: 'provisional' })
  })

  it('keeps the monthly overview on the period total while a draft only counts completed sessions', () => {
    const now = Date.parse('2026-10-15T00:00:00Z')
    expect(tuitionOverviewFigures('Monthly', 2000, [invoice({
      feeType: 'Monthly', status: 'Draft', units: 2, amount: 4000, cycleSessions: 0,
      periodNumber: 1, periodStart: '2026-10-01T00:00:00Z', periodEnd: '2026-10-31T17:00:00Z',
    })], 1, now, {
      periodStart: '2026-10-01',
      periodEnd: '2026-10-31',
      scheduledSessions: 5,
    })).toMatchObject({
      amount: 10000,
      caption: '5 buổi trong kỳ',
      term: 'Kỳ 1 · 01/10/2026 – 31/10/2026',
    })
  })

  it('shows a per-session period from the class start date before invoices exist', () => {
    expect(tuitionOverviewFigures('PerSession', 2000, [], 4, Date.parse('2026-10-15T00:00:00Z'), {
      periodStart: '2026-10-18',
      periodEnd: '2026-10-25',
    })).toMatchObject({
      amount: 0,
      caption: '0/4 buổi',
      term: 'Kỳ 1 · 18/10/2026 – 25/10/2026',
    })
  })

  it('shows per-session progress as X/N buổi without per-unit pricing', () => {
    expect(tuitionOverviewFigures('PerSession', 2000, [], 8, Date.parse('2026-10-15T00:00:00Z'))).toMatchObject({ amount: 0, caption: '0/8 buổi' })
    expect(tuitionOverviewFigures('PerSession', 2000, [invoice({ status: 'Draft', units: 2, amount: 4000, cycleSessions: 8 })])).toMatchObject({
      amount: 4000,
      caption: '2/8 buổi',
    })
  })
})

describe('tuition release chip', () => {
  const now = Date.parse('2026-10-15T00:00:00Z')

  it('counts down the nearest 48-hour review and switches to published when the hour has passed', () => {
    const review = invoice({ status: 'Review', reviewDeadline: '2026-10-16T02:30:00Z' })
    expect(tuitionReleaseChip('PerSession', [review], now)).toEqual({ kind: 'countdown', deadline: Date.parse('2026-10-16T02:30:00Z') })
    expect(formatTuitionCountdown(Date.parse('2026-10-16T02:30:00Z') - now)).toBe('26:30:00')
    expect(formatTuitionCountdown(90_000)).toBe('0:01:30')
    expect(tuitionReleaseChip('PerSession', [review], Date.parse('2026-10-16T02:30:00Z'))).toEqual({ kind: 'published' })
  })

  it('shows provisional for per-session when sessions are still accumulating or units < cycle', () => {
    expect(tuitionReleaseChip('PerSession', [invoice({ status: 'Draft' })], now, 0, 8)).toEqual({ kind: 'provisional' })
    expect(tuitionReleaseChip('PerSession', [invoice({ status: 'Unpaid', feeType: 'Monthly' })], now, 0, 1)).toEqual({ kind: 'provisional' })
  })

  it('shows published on the overview card after an invoice is issued and cycle reached', () => {
    expect(tuitionReleaseChip('PerSession', [invoice({ status: 'Unpaid', feeType: 'PerSession' })], now, 8, 8)).toEqual({ kind: 'published' })
    expect(tuitionReleaseChip('Monthly', [invoice({ status: 'Unpaid', feeType: 'Monthly' })], now)).toEqual({ kind: 'published' })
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

describe('periodLabel and period filtering helpers', () => {
  it('labels monthly cycles by their start month with zero-padded month and inclusive date range', () => {
    const dec = {
      feeType: 'Monthly',
      month: 12,
      year: 2026,
      periodMonths: 1,
      periodStart: '2026-12-14T17:00:00Z',
      periodEnd: '2027-01-15T17:00:00Z',
    }
    const jan = {
      feeType: 'Monthly',
      month: 1,
      year: 2027,
      periodMonths: 1,
      periodStart: '2027-01-15T17:00:00Z',
      periodEnd: '2027-02-14T17:00:00Z',
    }
    const feb = {
      feeType: 'Monthly',
      month: 2,
      year: 2027,
      periodMonths: 1,
      periodStart: '2027-02-14T17:00:00Z',
      periodEnd: '2027-03-15T17:00:00Z',
    }

    expect(tuitionPeriodInfo(dec)).toMatchObject({
      key: 'month:2026-12',
      kind: 'month',
      title: 'Tháng 12/2026',
      subtitle: '15/12/2026 – 15/01/2027',
    })
    expect(periodLabel(dec)).toBe('Tháng 12/2026 (15/12/2026 – 15/01/2027)')
    expect(periodLabel(jan)).toBe('Tháng 01/2027 (16/01/2027 – 14/02/2027)')
    expect(periodLabel(feb)).toBe('Tháng 02/2027 (15/02/2027 – 15/03/2027)')
  })

  it('labels per-session cycles as Kỳ with full dates and handles missing date ranges cleanly', () => {
    const perSession = {
      feeType: 'PerSession',
      month: 12,
      year: 2026,
      periodMonths: 0,
      cycleSessions: 8,
      periodNumber: 1,
      periodStart: '2026-12-01T01:00:00Z',
      periodEnd: '2026-12-28T02:00:00Z',
    }
    expect(tuitionPeriodInfo(perSession)).toMatchObject({
      key: 'period:2026-1',
      kind: 'period',
      title: 'Kỳ 1/2026',
      subtitle: '8 buổi · 01/12/2026 – 28/12/2026',
    })
    expect(periodLabel(perSession)).toBe('Kỳ 1/2026 · 8 buổi (01/12/2026 – 28/12/2026)')

    expect(periodLabel({
      feeType: 'PerSession',
      month: 1,
      year: 2027,
      periodMonths: 0,
      periodNumber: 2,
    })).toBe('Kỳ 2/2027')
  })

  it('builds flat or grouped filter options ordered newest first', () => {
    const monthlyOnly = buildTuitionPeriodFilterOptions([
      { feeType: 'Monthly', month: 12, year: 2026, periodMonths: 1, periodStart: '2026-12-14T17:00:00Z', periodEnd: '2027-01-15T17:00:00Z' },
      { feeType: 'Monthly', month: 1, year: 2027, periodMonths: 1, periodStart: '2027-01-15T17:00:00Z', periodEnd: '2027-02-14T17:00:00Z' },
      { feeType: 'Monthly', month: 12, year: 2026, periodMonths: 1, periodStart: '2026-12-19T17:00:00Z', periodEnd: '2027-01-15T17:00:00Z' },
    ], 'Monthly')
    expect(monthlyOnly.allLabel).toBe('Tất cả tháng')
    expect(monthlyOnly.options).toEqual([
      { value: 'All', label: 'Tất cả tháng' },
      { value: 'month:2027-01', label: 'Tháng 01/2027' },
      { value: 'month:2026-12', label: 'Tháng 12/2026' },
    ])

    const mixed = buildTuitionPeriodFilterOptions([
      { feeType: 'Monthly', month: 12, year: 2026, periodMonths: 1, periodStart: '2026-12-14T17:00:00Z', periodEnd: '2027-01-15T17:00:00Z' },
      { feeType: 'PerSession', month: 1, year: 2027, periodMonths: 0, cycleSessions: 8, periodNumber: 1, periodStart: '2027-01-02T01:00:00Z', periodEnd: '2027-01-30T02:00:00Z' },
    ])
    expect(mixed.allLabel).toBe('Tất cả tháng/kỳ')
    expect(mixed.options).toEqual([
      { value: 'All', label: 'Tất cả tháng/kỳ' },
      { label: 'Theo tháng', options: [{ value: 'month:2026-12', label: 'Tháng 12/2026' }] },
      { label: 'Theo kỳ', options: [{ value: 'period:2027-1', label: 'Kỳ 1/2027' }] },
    ])
  })
})
