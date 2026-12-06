import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { money } from '@/features/tuition'
import { chartTooltipStyle, statusPalette } from '@/shared/utils/chartTheme'
import type { TeacherDashboardData } from '../../hooks/useTeacherDashboard'
import { DashboardWidget, WidgetEmpty } from './DashboardWidget'

const series = [
  { key: 'paid', label: 'Đã thu', color: statusPalette.done },
  { key: 'pending', label: 'Chờ xác nhận', color: statusPalette.pending },
  { key: 'notDue', label: 'Chưa đến hạn', color: statusPalette.neutral },
] as const

const millions = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })
const toMillions = (value: number) => millions.format(value / 1e6)

export function DashboardTuitionChart({ dashboard }: { dashboard: TeacherDashboardData }) {
  const { tuition, monthly } = dashboard
  const data = monthly.map(point => ({ ...point, label: point.isCurrent ? `${point.label} (đang thu)` : point.label }))
  const empty = monthly.every(point => point.total === 0)

  return (
    <DashboardWidget
      className="tdash-chart tdash-chart--tuition"
      title="Học phí 6 tháng gần nhất"
      subtitle="Triệu đồng · theo kỳ hóa đơn đã phát hành"
      extra={<Legend />}
      loading={tuition.isLoading}
      error={tuition.isError ? 'Không tải được học phí' : null}
      onRetry={() => void tuition.refetch()}
    >
      {empty ? <WidgetEmpty>Chưa có hóa đơn đã phát hành trong 6 tháng này.</WidgetEmpty> : (
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data} margin={{ top: 24, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--tdash-grid)" />
            <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: 'var(--tc-border)' }} tick={{ fontSize: 12 }} />
            <YAxis domain={[0, 'auto']} tickFormatter={toMillions} tickLine={false} axisLine={false} width={44} tick={{ fontSize: 12 }} />
            <Tooltip
              {...chartTooltipStyle}
              cursor={{ fill: 'rgb(15 23 42 / 0.04)' }}
              formatter={(value, name) => [money(Number(value)), name]}
            />
            {series.map((item, index) => (
              <Bar
                key={item.key}
                dataKey={item.key}
                name={item.label}
                stackId="tuition"
                fill={item.color}
                maxBarSize={44}
                radius={index === series.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
              >
                {index === series.length - 1 ? (
                  <LabelList
                    dataKey="total"
                    position="top"
                    formatter={(value: unknown) => Number(value) > 0 ? toMillions(Number(value)) : ''}
                    className="tdash-bar-label"
                  />
                ) : null}
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
    </DashboardWidget>
  )
}

function Legend() {
  return (
    <ul className="tdash-legend" aria-label="Chú giải">
      {series.map(item => <li key={item.key}><i style={{ background: item.color }} />{item.label}</li>)}
    </ul>
  )
}
