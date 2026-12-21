import { Segmented } from 'antd'
import { useEffect, useState } from 'react'
import {
  Area, Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { formatCurrency } from '@/shared/utils/formatCurrency'
import type { AdminOverview } from '../types/admin.types'

export type ResultPeriod = 'month' | 'quarter' | 'half' | 'all'
export type ChartKind = 'bar' | 'line' | 'area'

export const PERIOD_OPTIONS: Array<{ value: ResultPeriod; label: string }> = [
  { value: 'month', label: 'Tháng này' },
  { value: 'quarter', label: '3 tháng' },
  { value: 'half', label: '6 tháng' },
  { value: 'all', label: 'Từ đầu đến nay' },
]
const KIND_OPTIONS: Array<{ value: ChartKind; label: string }> = [
  { value: 'bar', label: 'Cột' },
  { value: 'line', label: 'Đường' },
  { value: 'area', label: 'Vùng' },
]
const MONTHS_OF: Record<Exclude<ResultPeriod, 'all'>, number> = { month: 1, quarter: 3, half: 6 }

const compactVnd = (value: number) => new Intl.NumberFormat('vi-VN', { notation: 'compact' }).format(value)

export interface Totals { revenue: number; cost: number }

/** Money in and money out for a period. "all" uses the lifetime totals, not the 6-month chart window. */
export function totalsFor(data: Pick<AdminOverview, 'revenueChart' | 'totalRevenueVnd' | 'totalAiCostVnd'>, period: ResultPeriod): Totals {
  if (period === 'all') return { revenue: data.totalRevenueVnd, cost: data.totalAiCostVnd }
  const slice = data.revenueChart.slice(-MONTHS_OF[period])
  return {
    revenue: slice.reduce((sum, point) => sum + point.revenueVnd, 0),
    cost: slice.reduce((sum, point) => sum + point.aiCostVnd, 0),
  }
}

/** Monthly rows of money in and money out. */
export function chartRows(data: Pick<AdminOverview, 'revenueChart'>) {
  return data.revenueChart.map((point) => ({ month: point.month, revenue: point.revenueVnd, cost: point.aiCostVnd }))
}

/** Eases a number from 0 (or its previous value) to the target so figures feel alive when the period changes. */
function useCountUp(target: number) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(target); return }
    const from = shown
    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const t = Math.min((now - start) / 700, 1)
      setShown(Math.round(from + (target - from) * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target])
  return shown
}

function Row({ sign, label, caption, amount, kind }: { sign?: string; label: string; caption: string; amount: number; kind: 'in' | 'out' }) {
  const shown = useCountUp(amount)
  return (
    <div className={`admin-ledger__row admin-ledger__row--${kind}`}>
      <span className="admin-ledger__sign" aria-hidden>{sign ?? '+'}</span>
      <span className="admin-ledger__name"><b>{label}</b><small>{caption}</small></span>
      <i className="admin-ledger__dots" aria-hidden />
      <b className="admin-ledger__amount">{formatCurrency(shown)}</b>
    </div>
  )
}

/** A balance scale: the heavier side (money in vs money out) sinks, so the two amounts compare at a glance. */
function Scale({ revenue, cost }: { revenue: number; cost: number }) {
  const peak = Math.max(revenue, cost)
  const angle = peak === 0 ? 0 : Math.max(-1, Math.min(1, (cost - revenue) / peak)) * 13
  const drop = Math.sin((angle * Math.PI) / 180) * 90
  const tilt = { transform: `rotate(${angle}deg)`, transformOrigin: '120px 30px' }
  const pan = (x: number, dy: number, label: string, cls: string) => (
    <g className="admin-scale__pan" style={{ transform: `translateY(${dy}px)` }}>
      <path d={`M${x} 30 L${x - 32} 92 M${x} 30 L${x + 32} 92`} className="admin-scale__rope" />
      <path d={`M${x - 40} 92 H${x + 40} Q${x + 34} 116 ${x} 116 Q${x - 34} 116 ${x - 40} 92Z`} className={cls} />
      <text x={x} y={108} textAnchor="middle" className="admin-scale__text">{label}</text>
    </g>
  )
  return (
    <svg viewBox="0 0 240 170" className="admin-scale" role="img" aria-label={angle > 0 ? 'Chi nặng hơn thu' : angle < 0 ? 'Thu nặng hơn chi' : 'Thu và chi cân bằng'}>
      <path d="M120 30 V148 M82 150 H158" className="admin-scale__post" />
      <g className="admin-scale__beam" style={tilt}>
        <path d="M30 30 H210" className="admin-scale__bar" />
        <circle cx="30" cy="30" r="4" /><circle cx="210" cy="30" r="4" />
      </g>
      {pan(30, -drop, 'THU', 'admin-scale__dish admin-scale__dish--in')}
      {pan(210, drop, 'CHI', 'admin-scale__dish admin-scale__dish--out')}
      <circle cx="120" cy="30" r="7" className="admin-scale__pivot" />
    </svg>
  )
}

/** Money in and money out for the chosen period: the scale on the left, the two amounts on the right. */
export function ResultSummary({ totals }: { totals: Totals; period?: ResultPeriod }) {
  return (
    <section aria-label="Thu chi">
      <div className="admin-ledger">
        <Scale revenue={totals.revenue} cost={totals.cost} />
        <div className="admin-ledger__sheet">
          <Row kind="in" sign="+" label="Thu vào" caption="Khách đã trả để mua gói" amount={totals.revenue} />
          <Row kind="out" sign="−" label="Chi ra" caption="Trả cho AI khi khách dùng" amount={totals.cost} />
        </div>
      </div>
    </section>
  )
}

/** Monthly money in and out. */
export function ResultChart({ data }: { data: AdminOverview }) {
  const [kind, setKind] = useState<ChartKind>('bar')
  const rows = chartRows(data)
  return (
    <section className="admin-card admin-panel" aria-label="Thu chi theo tháng">
      <header className="admin-card__head">
        <div>
          <h2>Thu chi theo tháng</h2>
          <span className="admin-card__sub">Chi ra mới tính chi phí AI.</span>
        </div>
        <Segmented size="small" aria-label="Loại biểu đồ" options={KIND_OPTIONS} value={kind} onChange={(v) => setKind(v as ChartKind)} />
      </header>
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="month" tickLine={false} />
          <YAxis tickFormatter={compactVnd} width={52} tickLine={false} axisLine={false} />
          <Tooltip formatter={(value) => formatCurrency(Number(value))} />
          <Legend iconType="circle" />
          {kind === 'bar' ? <Bar dataKey="revenue" name="Thu vào" fill="#ff5c00" radius={[6, 6, 0, 0]} maxBarSize={28} isAnimationActive={false} /> : null}
          {kind === 'bar' ? <Bar dataKey="cost" name="Chi ra" fill="#0b2f66" radius={[6, 6, 0, 0]} maxBarSize={28} isAnimationActive={false} /> : null}
          {kind === 'line' ? <Line type="monotone" dataKey="revenue" name="Thu vào" stroke="#ff5c00" strokeWidth={2.5} isAnimationActive={false} /> : null}
          {kind === 'line' ? <Line type="monotone" dataKey="cost" name="Chi ra" stroke="#0b2f66" strokeWidth={2.5} isAnimationActive={false} /> : null}
          {kind === 'area' ? <Area type="monotone" dataKey="revenue" name="Thu vào" stroke="#ff5c00" fill="#ff5c00" fillOpacity={0.18} strokeWidth={2} isAnimationActive={false} /> : null}
          {kind === 'area' ? <Area type="monotone" dataKey="cost" name="Chi ra" stroke="#0b2f66" fill="#0b2f66" fillOpacity={0.14} strokeWidth={2} isAnimationActive={false} /> : null}
        </ComposedChart>
      </ResponsiveContainer>
    </section>
  )
}
