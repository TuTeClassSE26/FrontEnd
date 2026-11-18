import dayjs from 'dayjs'

export const money = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)}đ`

export function collectedTuitionPoint(invoice: {
  amount: number
  status: string
  dueDate: string
  payments?: readonly { status: string; reviewedAt: string | null }[] | null
}) {
  const confirmed = (invoice.payments ?? []).filter(payment => payment.status === 'Confirmed' && payment.reviewedAt)
  if (confirmed.length > 0) {
    const reviewedAt = confirmed.map(payment => payment.reviewedAt!).sort().at(-1)!
    return { amount: invoice.amount, date: dayjs(reviewedAt) }
  }
  if (invoice.status === 'Paid') return { amount: invoice.amount, date: dayjs(invoice.dueDate) }
  return null
}

export function collectedTuitionAmount(invoices: readonly {
  amount: number
  status: string
  dueDate: string
  payments?: readonly { status: string; reviewedAt: string | null }[] | null
}[]) {
  return invoices.reduce((sum, invoice) => sum + (collectedTuitionPoint(invoice)?.amount ?? 0), 0)
}

export function formatTuitionCountdown(remainingMs: number) {
  const secondsLeft = Math.max(0, Math.floor(remainingMs / 1000))
  const hours = Math.floor(secondsLeft / 3600)
  const minutes = Math.floor((secondsLeft % 3600) / 60)
  const seconds = secondsLeft % 60
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${hours}:${pad(minutes)}:${pad(seconds)}`
}

export function formatTuitionPeriodEnd(periodEnd?: string | null) {
  if (!periodEnd) return ''
  const end = dayjs(periodEnd)
  return end.isValid() ? end.subtract(1, 'minute').format('DD/MM/YYYY') : ''
}

type OverviewInvoice = {
  status: string
  units?: number
  amount?: number
  unitAmount?: number
  feeType?: string
  cycleSessions?: number
  periodNumber?: number
  periodStart?: string
  periodEnd?: string
  dueDate?: string
  reviewDeadline?: string | null
}

const publishedStatuses = ['Unpaid', 'Pending', 'Paid']

function sameFee(feeType: string | undefined, invoice: OverviewInvoice) {
  return !invoice.feeType || !feeType || invoice.feeType === feeType
}

function leadInvoice(invoices: OverviewInvoice[]) {
  return invoices.reduce<OverviewInvoice | null>((best, invoice) => !best || (invoice.units ?? 0) > (best.units ?? 0) ? invoice : best, null)
}

function dueMillis(invoice: OverviewInvoice) {
  const value = invoice.dueDate ? Date.parse(invoice.dueDate) : Number.NaN
  return Number.isFinite(value) ? value : Number.POSITIVE_INFINITY
}

function reviewMillis(invoice: OverviewInvoice) {
  const value = invoice.reviewDeadline ? Date.parse(invoice.reviewDeadline) : Number.NaN
  return Number.isFinite(value) ? value : Number.NaN
}

function termLabel(invoice: OverviewInvoice | null, feeType: string | undefined) {
  if (!invoice) return 'Kỳ tiếp theo'
  const period = `Kỳ ${invoice.periodNumber ?? 1}`
  if (!invoice.periodStart || !invoice.periodEnd) return period
  const start = dayjs(invoice.periodStart)
  const endText = feeType === 'Monthly' ? formatTuitionPeriodEnd(invoice.periodEnd) : dayjs(invoice.periodEnd).format('DD/MM/YYYY')
  return start.isValid() && endText ? `${period} · ${start.format('DD/MM/YYYY')} – ${endText}` : period
}

export type TuitionOverviewScope = {
  periodStart?: string | null
  periodEnd?: string | null
  scheduledSessions?: number
}

function calendarTerm(start?: string | null, end?: string | null, periodNumber = 1) {
  if (!start) return ''
  const startDate = dayjs(start)
  if (!startDate.isValid()) return ''
  const endDate = end ? dayjs(end) : null
  const range = endDate?.isValid()
    ? `${startDate.format('DD/MM/YYYY')} – ${endDate.format('DD/MM/YYYY')}`
    : `từ ${startDate.format('DD/MM/YYYY')}`
  return `Kỳ ${periodNumber} · ${range}`
}

function focusInvoices(feeType: string | undefined, invoices: OverviewInvoice[], now: number) {
  const relevant = invoices.filter(invoice => sameFee(feeType, invoice))
  const futureReview = relevant.filter(invoice => invoice.status === 'Review' && reviewMillis(invoice) > now)
  if (futureReview.length > 0) return { invoices: futureReview, phase: 'countdown' as const }
  const inWindow = relevant.filter(invoice => publishedStatuses.includes(invoice.status) && dueMillis(invoice) > now)
  if (inWindow.length > 0) {
    const period = Math.max(...inWindow.map(invoice => invoice.periodNumber ?? 0))
    const group = period > 0 ? inWindow.filter(invoice => (invoice.periodNumber ?? 0) === period) : inWindow
    return { invoices: group, phase: 'published' as const }
  }
  const expiredReview = relevant.filter(invoice => invoice.status === 'Review' && reviewMillis(invoice) <= now)
  if (expiredReview.length > 0) return { invoices: expiredReview, phase: 'published' as const }
  const drafts = relevant.filter(invoice => invoice.status === 'Draft')
  if (drafts.length > 0) return { invoices: drafts, phase: 'provisional' as const }
  return { invoices: [] as OverviewInvoice[], phase: relevant.length > 0 ? 'provisional' as const : null }
}

export function tuitionOverviewFigures(
  feeType: string | undefined,
  feeAmount: number,
  invoices: OverviewInvoice[],
  cycleSessions = 8,
  now = Date.now(),
  scope?: TuitionOverviewScope,
) {
  if (feeType !== 'PerSession' && feeType !== 'Monthly') {
    return { amount: feeAmount, caption: 'Không thu học phí', units: 0, cycle: 0, term: '' }
  }
  const focus = focusInvoices(feeType, invoices, now)
  const lead = leadInvoice(focus.invoices)
  const cycle = feeType === 'PerSession'
    ? ((lead?.cycleSessions && lead.cycleSessions > 0) ? lead.cycleSessions : cycleSessions)
    : 0
  const units = lead?.units ?? 0
  const configuredTerm = calendarTerm(scope?.periodStart, scope?.periodEnd, lead?.periodNumber ?? 1)
  const term = lead?.periodStart && lead?.periodEnd
    ? termLabel(lead, feeType)
    : configuredTerm || (focus.phase === 'provisional' ? 'Kỳ tiếp theo' : '')
  if (feeType === 'Monthly') {
    const scheduled = scope?.scheduledSessions
    const showPeriodTotal = typeof scheduled === 'number' && focus.phase !== 'published'
    const sessions = showPeriodTotal ? scheduled : (lead?.units ?? scheduled ?? 0)
    const amount = showPeriodTotal
      ? scheduled * feeAmount
      : (lead?.amount ?? sessions * feeAmount)
    return { amount, caption: `${sessions} buổi trong kỳ`, units: sessions, cycle: 0, term }
  }
  const amount = lead?.amount ?? (units * (lead?.unitAmount ?? feeAmount))
  return { amount, caption: `${units}/${cycle} buổi`, units, cycle, term }
}

type ReleaseInvoice = {
  status: string
  feeType?: string
  reviewDeadline?: string | null
  units?: number
  cycleSessions?: number
}

export function tuitionReleaseChip(
  feeType: string | undefined,
  invoices: ReleaseInvoice[],
  now: number,
  _units = 0,
  _cycle = 8
): { kind: 'provisional' } | { kind: 'countdown'; deadline: number } | { kind: 'published' } | null {
  if (feeType !== 'PerSession' && feeType !== 'Monthly') return null
  const focus = focusInvoices(feeType, invoices, now)
  if (focus.phase === 'countdown') {
    const deadline = focus.invoices
      .map(reviewMillis)
      .filter(value => Number.isFinite(value) && value > now)
      .sort((left, right) => left - right)[0]
    return deadline === undefined ? { kind: 'published' } : { kind: 'countdown', deadline }
  }
  if (focus.phase === 'published') return { kind: 'published' }
  if (focus.phase === 'provisional') return { kind: 'provisional' }
  return feeType === 'PerSession' || feeType === 'Monthly' ? { kind: 'provisional' } : null
}

type IssueInvoice = {
  status: string
  feeType?: string
  units: number
  cycleSessions?: number
  reviewDeadline?: string | null
  periodEnd?: string
  dueDate?: string
}

export function tuitionIssueHint(invoice: IssueInvoice, now: number) {
  if (invoice.status === 'Review') {
    const deadline = invoice.reviewDeadline ? Date.parse(invoice.reviewDeadline) : Number.NaN
    if (Number.isFinite(deadline) && deadline > now) {
      return `Còn ${formatTuitionCountdown(deadline - now)} · tự phát hành khi hết giờ`
    }
    return 'Đã phát hành'
  }
  if (invoice.status === 'Draft') {
    if (invoice.feeType === 'PerSession' || (invoice.cycleSessions ?? 0) > 0) {
      const cycle = invoice.cycleSessions ?? 0
      const progress = cycle > 0 ? `${invoice.units}/${cycle}` : `${invoice.units}`
      return `Đang tính ${progress} buổi · phát hành sau khi đủ buổi và kiểm tra 48 giờ`
    }
    const end = formatTuitionPeriodEnd(invoice.periodEnd)
    return end ? `Chưa phát hành · hết kỳ ${end}` : 'Chưa phát hành · khi hết kỳ'
  }
  if (invoice.status === 'Unpaid') {
    return invoice.dueDate ? `Đã phát hành · hạn ${dayjs(invoice.dueDate).format('DD/MM/YYYY')}` : 'Đã phát hành'
  }
  return null
}
export function periodLabel(item: { month: number; year: number; periodMonths: number; cycleSessions?: number; periodNumber?: number; periodStart?: string; periodEnd?: string }) {
  if (item.cycleSessions && item.periodStart && item.periodEnd)
    return `Kỳ ${item.periodNumber ?? 1}/${item.year} · ${item.cycleSessions} buổi (${dayjs(item.periodStart).format('DD/MM')} – ${dayjs(item.periodEnd).format('DD/MM/YYYY')})`;
  const end = dayjs(`${item.year}-${String(item.month).padStart(2, '0')}-01`).add(item.periodMonths - 1, 'month')
  return item.periodMonths === 1 ? `Tháng ${item.month}/${item.year}` : `Kỳ ${item.month}/${item.year} – ${end.format('MM/YYYY')}`
}
