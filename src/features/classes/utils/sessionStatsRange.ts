import dayjs, { type Dayjs } from 'dayjs'

export type SessionStatsMode = 'week' | 'month' | 'year' | 'custom'

export interface SessionStatsRange {
  /** Inclusive start, ISO string. */
  start: string
  /** Exclusive end, ISO string. */
  end: string
  label: string
}

/** Monday of the week containing the day (the app's weeks run Monday → Sunday). */
export function startOfMondayWeek(value: Dayjs) {
  return value.startOf('day').subtract((value.day() + 6) % 7, 'day')
}

export function weekLabel(value: Dayjs) {
  const start = startOfMondayWeek(value)
  const end = start.add(6, 'day')
  return `${start.format('DD/MM')} – ${end.format('DD/MM/YYYY')}`
}

/** Local-time range [start, end) for the chosen period. */
export function sessionStatsRange(
  mode: SessionStatsMode,
  anchor: Dayjs,
  custom?: [Dayjs, Dayjs] | null,
): SessionStatsRange {
  if (mode === 'custom' && custom) {
    const [from, to] = custom[0].isAfter(custom[1]) ? [custom[1], custom[0]] : custom
    const start = from.startOf('day')
    const end = to.startOf('day').add(1, 'day')
    return {
      start: start.toISOString(),
      end: end.toISOString(),
      label: `${start.format('DD/MM/YYYY')} – ${to.format('DD/MM/YYYY')}`,
    }
  }

  if (mode === 'week') {
    const start = startOfMondayWeek(anchor)
    return { start: start.toISOString(), end: start.add(7, 'day').toISOString(), label: `Tuần ${weekLabel(anchor)}` }
  }

  if (mode === 'year') {
    const start = anchor.startOf('year')
    return { start: start.toISOString(), end: start.add(1, 'year').toISOString(), label: `Năm ${start.format('YYYY')}` }
  }

  const start = anchor.startOf('month')
  return { start: start.toISOString(), end: start.add(1, 'month').toISOString(), label: `Tháng ${start.format('MM/YYYY')}` }
}

/** Inclusive first and last day of a range, to seed the "Từ ngày" / "Đến ngày" pickers. */
export function customRangeFrom(range: SessionStatsRange): [Dayjs, Dayjs] {
  return [dayjs(range.start), dayjs(range.end).subtract(1, 'day')]
}
