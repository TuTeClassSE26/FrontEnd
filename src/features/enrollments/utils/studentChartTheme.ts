import type { CSSProperties } from 'react'

/**
 * Bảng màu biểu đồ của khu vực học sinh, lấy từ theme chung:
 * cam chủ đạo (--tc-primary-600) và các tone của workspace dock.
 */
export const studentChartPalette = {
  primary: '#ea580c',
  blue: '#2876ef',
  green: '#18a66a',
  violet: '#8859ef',
  rose: '#ef4c8c',
  amber: '#f19a1a',
  track: '#f1f5f9',
} as const

const classSeriesColors = [
  studentChartPalette.primary,
  studentChartPalette.blue,
  studentChartPalette.green,
  studentChartPalette.violet,
  studentChartPalette.rose,
  studentChartPalette.amber,
]

/** Mỗi lớp giữ một màu cố định trên mọi biểu đồ, theo thứ tự trong danh sách lớp. */
export function classColorResolver(classNames: readonly string[]) {
  const order = [...classNames]
  return (className: string) => {
    let index = order.indexOf(className)
    if (index < 0) {
      order.push(className)
      index = order.length - 1
    }
    return classSeriesColors[index % classSeriesColors.length]
  }
}

export const attendanceColors = {
  present: studentChartPalette.green,
  absent: studentChartPalette.rose,
} as const

export const scoreBands = [
  { label: 'Giỏi (≥ 8)', min: 8, color: studentChartPalette.green },
  { label: 'Khá (6,5 – 8)', min: 6.5, color: studentChartPalette.blue },
  { label: 'Trung bình (5 – 6,5)', min: 5, color: studentChartPalette.amber },
  { label: 'Yếu (< 5)', min: Number.NEGATIVE_INFINITY, color: studentChartPalette.rose },
] as const

export function scoreBandColor(score: number) {
  return (scoreBands.find(band => score >= band.min) ?? scoreBands[scoreBands.length - 1]).color
}

export const chartTooltipStyle: {
  contentStyle: CSSProperties
  labelStyle: CSSProperties
  itemStyle: CSSProperties
} = {
  contentStyle: {
    padding: '8px 12px',
    border: '1px solid #e2e8f0',
    borderRadius: 12,
    background: '#ffffff',
    boxShadow: '0 12px 28px rgb(15 23 42 / 0.12)',
  },
  labelStyle: { marginBottom: 4, color: '#0f172a', fontWeight: 700 },
  itemStyle: { padding: 0, fontWeight: 600 },
}

export const barCursor = { fill: 'rgb(234 88 12 / 0.06)' }
export const lineCursor = { stroke: '#cbd5e1', strokeDasharray: '4 4' }
