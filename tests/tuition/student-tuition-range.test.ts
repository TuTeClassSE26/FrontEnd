import { describe, expect, it } from 'vitest'
import dayjs from 'dayjs'
import type { TuitionInvoice } from '@/features/tuition/types/tuition.types'
import { invoiceDate, inTuitionRange, tuitionChartRows, tuitionRange } from '@/features/tuition/utils/studentTuitionRange'

function invoice(overrides: Partial<TuitionInvoice>): TuitionInvoice {
  return {
    invoiceId: 'i', classId: 'math', className: 'Toán 9A', studentId: 's', studentName: 'Minh Anh',
    month: 10, year: 2026, periodMonths: 1, amount: 100, dueDate: '2026-10-10T16:59:59Z',
    status: 'Unpaid', isOverdue: false, feeType: 'Monthly', unitAmount: 100, units: 1, payments: [],
    ...overrides,
  }
}

const anyDay: [dayjs.Dayjs, dayjs.Dayjs] = [dayjs('2026-01-01'), dayjs('2026-01-02')]

describe('student tuition time range', () => {
  it('builds a Monday-to-Sunday week, a calendar month and an ordered custom range', () => {
    const week = tuitionRange('week', dayjs('2026-10-14'), anyDay)
    expect(week.start?.format('YYYY-MM-DD')).toBe('2026-10-12')
    expect(week.end?.format('YYYY-MM-DD')).toBe('2026-10-18')
    expect(week.bucket).toBe('day')

    const month = tuitionRange('month', dayjs('2026-10-14'), anyDay)
    expect([month.start?.format('YYYY-MM-DD'), month.end?.format('YYYY-MM-DD')]).toEqual(['2026-10-01', '2026-10-31'])
    expect(month.label).toBe('Tháng 10/2026')
    expect(month.bucket).toBe('week')

    const custom = tuitionRange('custom', dayjs(), [dayjs('2026-12-31'), dayjs('2026-08-01')])
    expect(custom.label).toBe('01/08/2026 – 31/12/2026')
    expect(custom.bucket).toBe('month')

    expect(tuitionRange('all', dayjs(), anyDay)).toMatchObject({ start: null, end: null, label: 'Tất cả thời gian' })
  })

  it('places an issued invoice on its due date and an estimate on its period start', () => {
    expect(invoiceDate(invoice({})).format('YYYY-MM-DD')).toBe('2026-10-10')
    const draft = invoice({ status: 'Draft', dueDate: '0001-01-01T00:00:00', periodStart: '2026-11-01T00:00:00' })
    expect(invoiceDate(draft).format('YYYY-MM-DD')).toBe('2026-11-01')

    const october = tuitionRange('month', dayjs('2026-10-01'), anyDay)
    expect(inTuitionRange(invoice({}), october)).toBe(true)
    expect(inTuitionRange(draft, october)).toBe(false)
  })

  it('splits paid, pending and unpaid amounts per week and keeps empty weeks', () => {
    const rows = tuitionChartRows([
      invoice({ invoiceId: 'a', amount: 300, status: 'Paid' }),
      invoice({ invoiceId: 'b', amount: 200, status: 'Pending' }),
      invoice({ invoiceId: 'c', amount: 100, dueDate: '2026-10-20T16:59:59Z' }),
      invoice({ invoiceId: 'd', amount: 999, status: 'Draft' }),
      invoice({ invoiceId: 'e', amount: 999, dueDate: '2026-11-10T16:59:59Z' }),
    ], tuitionRange('month', dayjs('2026-10-15'), anyDay))

    expect(rows.map(row => row.label)).toEqual(['28/09–04/10', '05/10–11/10', '12/10–18/10', '19/10–25/10', '26/10–01/11'])
    expect(rows[1]).toMatchObject({ paid: 300, pending: 200, unpaid: 0 })
    expect(rows[3]).toMatchObject({ paid: 0, pending: 0, unpaid: 100 })
    expect(rows[0]).toMatchObject({ paid: 0, pending: 0, unpaid: 0 })
  })
})
