import { useMemo, useState } from 'react'
import { DatePicker, Segmented, Select } from 'antd'
import { BarChartOutlined } from '@ant-design/icons'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import dayjs from 'dayjs'
import type { TuitionInvoice } from '../types/tuition.types'
import { collectedTuitionPoint, money } from '../utils/tuitionPresentation'
import '../tuition.css'

export function TuitionRevenueChart({
  invoices,
  classes,
  title = 'Biểu đồ học phí',
  subtitle = 'Doanh thu học phí theo thời gian',
}: {
  invoices: TuitionInvoice[]
  classes?: { classId: string; className: string }[]
  title?: string
  subtitle?: string
}) {
  const [chartMode, setChartMode] = useState('Tháng')
  const [chartDate, setChartDate] = useState(dayjs())
  const [classId, setClassId] = useState('all')
  const visible = classId === 'all' ? invoices : invoices.filter(invoice => invoice.classId === classId)
  const chart = useMemo(() => {
    const records = visible.flatMap((invoice) => {
      const point = collectedTuitionPoint(invoice)
      return point ? [point] : []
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
  }, [visible, chartMode, chartDate])

  return (
    <section className="tuition-card">
      <header>
        <div className="tuition-card-heading">
          <span className="card-header-icon orange">
            <BarChartOutlined />
          </span>
          <div>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
        </div>

        <div className="tuition-toolbar">
          {classes ? (
            <Select
              aria-label="Lọc lớp trên biểu đồ"
              value={classId}
              onChange={setClassId}
              options={[{ value: 'all', label: 'Tất cả lớp' }, ...classes.map(item => ({ value: item.classId, label: item.className }))]}
            />
          ) : null}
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
              domain={[0, (max: number) => (max > 0 ? max : 1)]}
              ticks={chart.every(entry => entry.amount === 0) ? [0] : undefined}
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
