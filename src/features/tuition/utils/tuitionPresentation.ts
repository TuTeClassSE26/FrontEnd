import dayjs from 'dayjs'

export const money = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)}đ`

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

type OverviewInvoice = { status: string; units: number; amount: number; unitAmount: number }

export function tuitionOverviewFigures(feeType: string | undefined, feeAmount: number, invoices: OverviewInvoice[]) {
  if (feeType === 'PerSession') {
    const open = invoices.filter(invoice => invoice.status === 'Draft' || invoice.status === 'Review')
    const lead = open.reduce<OverviewInvoice | null>((best, invoice) => !best || invoice.units > best.units ? invoice : best, null)
    return {
      amount: lead?.amount ?? 0,
      caption: `${lead?.units ?? 0} buổi × ${money(lead?.unitAmount ?? feeAmount)}`,
    }
  }
  if (feeType === 'Monthly') {
    const open = invoices.filter(invoice => invoice.status === 'Draft' || invoice.status === 'Review')
    const lead = open.reduce<OverviewInvoice | null>((best, invoice) => !best || invoice.units > best.units ? invoice : best, null)
    const sessions = lead?.units ?? 0
    const unit = lead?.unitAmount ?? feeAmount
    return {
      amount: lead?.amount ?? 0,
      caption: `${sessions} buổi × ${money(unit)} · phát hành khi hết kỳ`,
    }
  }
  return { amount: feeAmount, caption: 'Không thu học phí' }
}

type ReleaseInvoice = { status: string; reviewDeadline?: string | null }

export function tuitionReleaseChip(invoices: ReleaseInvoice[], now: number): { kind: 'countdown'; deadline: number } | { kind: 'published' } | null {
  const deadlines = invoices
    .filter(invoice => invoice.status === 'Review' && invoice.reviewDeadline)
    .map(invoice => Date.parse(invoice.reviewDeadline!))
    .filter(deadline => Number.isFinite(deadline))
  const nextDeadline = deadlines.filter(deadline => deadline > now).sort((left, right) => left - right)[0]
  if (nextDeadline !== undefined) return { kind: 'countdown', deadline: nextDeadline }
  const published = invoices.some(invoice =>
    invoice.status === 'Unpaid' || invoice.status === 'Pending' || invoice.status === 'Paid'
    || (invoice.status === 'Review' && invoice.reviewDeadline && Date.parse(invoice.reviewDeadline) <= now))
  return published ? { kind: 'published' } : null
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
