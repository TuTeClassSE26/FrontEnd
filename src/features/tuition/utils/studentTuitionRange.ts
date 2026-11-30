import dayjs, { type Dayjs } from 'dayjs'
import type { TuitionInvoice } from '../types/tuition.types'

export type TuitionRangeMode = 'all' | 'week' | 'month' | 'custom'

export interface TuitionRange {
  /** Inclusive local start; null for all time. */
  start: Dayjs | null
  /** Inclusive local end; null for all time. */
  end: Dayjs | null
  label: string
  /** How the chart groups invoices. */
  bucket: 'day' | 'week' | 'month'
}

const dateFormat = 'DD/MM/YYYY'

/** Monday of the week that contains the day. */
export function startOfWeek(day: Dayjs) {
  return day.subtract((day.day() + 6) % 7, 'day').startOf('day')
}

export function weekLabel(day: Dayjs) {
  const start = startOfWeek(day)
  return `${start.format('DD/MM')} – ${start.add(6, 'day').format(dateFormat)}`
}

export function tuitionRange(mode: TuitionRangeMode, anchor: Dayjs, custom: [Dayjs, Dayjs]): TuitionRange {
  if (mode === 'week') {
    const start = startOfWeek(anchor)
    return { start, end: start.add(6, 'day').endOf('day'), label: `Tuần ${weekLabel(anchor)}`, bucket: 'day' }
  }
  if (mode === 'month') {
    return { start: anchor.startOf('month'), end: anchor.endOf('month'), label: `Tháng ${anchor.format('MM/YYYY')}`, bucket: 'week' }
  }
  if (mode === 'custom') {
    const [from, to] = custom[0].isAfter(custom[1]) ? [custom[1], custom[0]] : custom
    const start = from.startOf('day')
    const end = to.endOf('day')
    return {
      start,
      end,
      label: `${start.format(dateFormat)} – ${end.format(dateFormat)}`,
      bucket: end.diff(start, 'day') <= 62 ? 'week' : 'month',
    }
  }
  return { start: null, end: null, label: 'Tất cả thời gian', bucket: 'month' }
}

const isIssued = (invoice: TuitionInvoice) => invoice.status === 'Unpaid' || invoice.status === 'Pending' || invoice.status === 'Paid'

/**
 * The day an invoice belongs to on the timeline: its due date once issued,
 * otherwise the start of its period (an estimate has no due date yet).
 */
export function invoiceDate(invoice: TuitionInvoice): Dayjs {
  if (isIssued(invoice)) {
    const due = dayjs(invoice.dueDate)
    if (due.isValid() && due.year() > 1) return due
  }
  if (invoice.periodStart) {
    const start = dayjs(invoice.periodStart)
    if (start.isValid()) return start
  }
  return dayjs(`${invoice.year}-${String(invoice.month).padStart(2, '0')}-01`)
}

export function inTuitionRange(invoice: TuitionInvoice, range: TuitionRange) {
  if (!range.start || !range.end) return true
  const date = invoiceDate(invoice)
  return !date.isBefore(range.start) && !date.isAfter(range.end)
}

function bucketStart(day: Dayjs, bucket: TuitionRange['bucket']) {
  if (bucket === 'day') return day.startOf('day')
  if (bucket === 'week') return startOfWeek(day)
  return day.startOf('month')
}

function bucketLabel(start: Dayjs, bucket: TuitionRange['bucket']) {
  if (bucket === 'day') return start.format('DD/MM')
  if (bucket === 'week') return `${start.format('DD/MM')}–${start.add(6, 'day').format('DD/MM')}`
  return start.format('MM/YYYY')
}

export interface TuitionChartRow {
  label: string
  paid: number
  pending: number
  unpaid: number
}

/**
 * Issued tuition per day, week or month: what was paid, what waits for the teacher, and what is still owed.
 * Inside a chosen range every bucket is listed, so empty weeks still show as gaps.
 */
export function tuitionChartRows(invoices: TuitionInvoice[], range: TuitionRange): TuitionChartRow[] {
  const issued = invoices.filter(invoice => isIssued(invoice) && inTuitionRange(invoice, range))
  const rows = new Map<number, TuitionChartRow>()
  const step = range.bucket === 'day' ? 'day' : range.bucket === 'week' ? 'week' : 'month'

  if (range.start && range.end) {
    for (let cursor = bucketStart(range.start, range.bucket); !cursor.isAfter(range.end); cursor = cursor.add(1, step)) {
      rows.set(cursor.valueOf(), { label: bucketLabel(cursor, range.bucket), paid: 0, pending: 0, unpaid: 0 })
    }
  }
  for (const invoice of issued) {
    const start = bucketStart(invoiceDate(invoice), range.bucket)
    const row = rows.get(start.valueOf()) ?? { label: bucketLabel(start, range.bucket), paid: 0, pending: 0, unpaid: 0 }
    if (invoice.status === 'Paid') row.paid += invoice.amount
    else if (invoice.status === 'Pending') row.pending += invoice.amount
    else row.unpaid += invoice.amount
    rows.set(start.valueOf(), row)
  }
  return [...rows.entries()].sort(([left], [right]) => left - right).map(([, row]) => row)
}
