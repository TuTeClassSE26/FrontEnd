import { useMemo, useState } from 'react'
import { DatePicker, Segmented } from 'antd'
import { BarChartOutlined } from '@ant-design/icons'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import dayjs from 'dayjs'
import type { TuitionInvoice } from '../types/tuition.types'
import { money } from '../utils/tuitionPresentation'

export function TuitionRevenueChart({ invoices }: { invoices: TuitionInvoice[] }) {
  const [chartMode, setChartMode] = useState('Tháng')
  const [chartDate, setChartDate] = useState(dayjs())
  const chart = useMemo(() => {
    const records = invoices.flatMap((i) => {
      const confirmed = i.payments?.filter((p) => p.status === 'Confirmed' && p.reviewedAt) ?? []
      if (confirmed.length > 0) {
        return confirmed.map((p) => ({ amount: i.amount, date: dayjs(p.reviewedAt) }))
      }
      if (i.status === 'Paid') {
        return [{ amount: i.amount, date: dayjs(i.dueDate) }]
      }
      return []
    })
    const start =
      chartMode === 'Năm'
        ? chartDate.startOf('year').subtract(4, 'year')
        : chartMode === 'Tuần'
          ? chartDate.startOf('week')
          : chartDate.startOf('year')
    const length = chartMode === 'Năm' ? 5 : chartMode === 'Tuần' ? 7 : 12
    const unit =
      chartMode === 'Năm' ? 'year' : chartMode === 'Tuần' ? 'day' : 'month'
    return Array.from({ length }, (_, index) => {
      const point = start.add(index, unit)
      return {
        name: point.format(
          unit === 'year'
            ? 'YYYY'
            : unit === 'day'
              ? 'DD/MM'
              : '[Tháng] M',
        ),
        amount: records
          .filter((r) => r.date.isSame(point, unit))
          .reduce((sum, r) => sum + r.amount, 0),
      }
    })
  }, [invoices, chartMode, chartDate])

  return (
    <section className="tuition-card">
      <header>
        <div className="tuition-card-heading">
          <span className="card-header-icon orange">
            <BarChartOutlined />
          </span>
          <div>
            <h2>Biểu đồ học phí</h2>
            <p>Doanh thu học phí theo thời gian</p>
          </div>
        </div>

        <div className="tuition-toolbar">
          <DatePicker
            picker={chartMode === 'Tuần' ? 'date' : 'year'}
            value={chartDate}
            onChange={(v) => v && setChartDate(v)}
            allowClear={false}
            className="tuition-date-picker"
          />
          <Segmented
            options={['Tuần', 'Tháng', 'Năm']}
            value={chartMode}
            onChange={(v) => setChartMode(v as string)}
            className="tuition-segmented-pill"
          />
        </div>
      </header>

      <div className="tuition-chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chart}
            margin={{ top: 20, right: 20, left: 10, bottom: 10 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e2e8f0"
            />
            <XAxis
              dataKey="name"
              axisLine={{ stroke: '#cbd5e1' }}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }}
            />
            <YAxis
              width={70}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => {
                if (v === 0) return '0đ'
                if (Math.abs(v) >= 1000000)
                  return `${(v / 1000000).toLocaleString('vi-VN')} tr`
                if (Math.abs(v) >= 1000)
                  return `${(v / 1000).toLocaleString('vi-VN')}k`
                return `${v.toLocaleString('vi-VN')}đ`
              }}
              tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255, 101, 23, 0.06)' }}
              contentStyle={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 8px 24px rgba(7, 61, 123, 0.12)',
                padding: '10px 14px',
              }}
              formatter={(value) => [money(Number(value ?? 0)), 'Đã thu']}
              labelStyle={{
                color: '#073d7b',
                fontWeight: 700,
                marginBottom: 4,
              }}
            />
            <Bar dataKey="amount" name="Đã thu" radius={[8, 8, 0, 0]} maxBarSize={48}>
              {chart.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.name === 'Tháng 10' ? '#ff6517' : '#ff8539'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
