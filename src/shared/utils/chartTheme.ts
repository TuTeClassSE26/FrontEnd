import type { CSSProperties } from 'react'

/**
 * Bảng màu biểu đồ dùng chung: cam chủ đạo (--tc-primary-600) và các tone của workspace dock.
 * Chữ, trục và lưới của biểu đồ lấy màu theo token theme qua CSS của từng màn hình.
 */
export const chartPalette = {
  primary: '#ea580c',
  blue: '#2876ef',
  green: '#18a66a',
  violet: '#8859ef',
  rose: '#ef4c8c',
  amber: '#f19a1a',
  track: '#f1f5f9',
} as const

/**
 * Màu trạng thái dữ liệu (đã kiểm tra tương phản và mù màu): mỗi màu giữ một nghĩa trên cả trang.
 * Màu trạng thái luôn đi kèm chữ hoặc biểu tượng, không đứng một mình.
 */
export const statusPalette = {
  /** Đã dạy / Đã thu */
  done: '#257de0',
  /** Sắp tới */
  upcoming: '#00b894',
  /** Đã hủy / Chưa đến hạn */
  neutral: '#cbd5e1',
  /** Chờ xác nhận */
  pending: '#fbb315',
  /** Quá hạn: chỉ dùng cho KPI và nhãn quá hạn */
  critical: '#dc3c3d',
} as const

export const chartSeriesColors = [
  chartPalette.primary,
  chartPalette.blue,
  chartPalette.green,
  chartPalette.violet,
  chartPalette.rose,
  chartPalette.amber,
]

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
