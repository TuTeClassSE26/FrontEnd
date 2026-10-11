import dayjs from 'dayjs'

export const money = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)}đ`
export function periodLabel(item: { month: number; year: number; periodMonths: number; cycleSessions?: number; periodNumber?: number; periodStart?: string; periodEnd?: string }) {
  if (item.cycleSessions && item.periodStart && item.periodEnd)
    return `Kỳ ${item.periodNumber ?? 1}/${item.year} · ${item.cycleSessions} buổi (${dayjs(item.periodStart).format('DD/MM')} – ${dayjs(item.periodEnd).format('DD/MM/YYYY')})`;
  const end = dayjs(`${item.year}-${String(item.month).padStart(2, '0')}-01`).add(item.periodMonths - 1, 'month')
  return item.periodMonths === 1 ? `Tháng ${item.month}/${item.year}` : `Kỳ ${item.month}/${item.year} – ${end.format('MM/YYYY')}`
}
