import { chartPalette, chartSeriesColors } from '@/shared/utils/chartTheme'

export { barCursor, chartTooltipStyle, lineCursor } from '@/shared/utils/chartTheme'

/** Bảng màu biểu đồ của khu vực học sinh, dùng chung bảng màu của hệ thống. */
export const studentChartPalette = chartPalette

/** Mỗi lớp giữ một màu cố định trên mọi biểu đồ, theo thứ tự trong danh sách lớp. */
export function classColorResolver(classNames: readonly string[]) {
  const order = [...classNames]
  return (className: string) => {
    let index = order.indexOf(className)
    if (index < 0) {
      order.push(className)
      index = order.length - 1
    }
    return chartSeriesColors[index % chartSeriesColors.length]
  }
}

export const attendanceColors = {
  present: chartPalette.green,
  absent: chartPalette.rose,
} as const

export const scoreBands = [
  { label: 'Giỏi (≥ 8)', min: 8, color: chartPalette.green },
  { label: 'Khá (6,5 – 8)', min: 6.5, color: chartPalette.blue },
  { label: 'Trung bình (5 – 6,5)', min: 5, color: chartPalette.amber },
  { label: 'Yếu (< 5)', min: Number.NEGATIVE_INFINITY, color: chartPalette.rose },
] as const

export function scoreBandColor(score: number) {
  return (scoreBands.find(band => score >= band.min) ?? scoreBands[scoreBands.length - 1]).color
}
