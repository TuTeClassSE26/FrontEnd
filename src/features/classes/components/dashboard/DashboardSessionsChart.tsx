import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { chartTooltipStyle, statusPalette } from '@/shared/utils/chartTheme'
import type { TeacherDashboardData } from '../../hooks/useTeacherDashboard'
import { DashboardWidget, WidgetEmpty } from './DashboardWidget'

const series = [
  { key: 'rangeTaught', label: 'Đã dạy', color: statusPalette.done, text: '#ffffff' },
  { key: 'rangeUpcoming', label: 'Sắp tới', color: statusPalette.upcoming, text: '#ffffff' },
  { key: 'rangeCancelled', label: 'Đã hủy', color: statusPalette.neutral, text: '#334155' },
] as const

export function DashboardSessionsChart({ dashboard, periodLabel }: { dashboard: TeacherDashboardData; periodLabel: string }) {
  const { stats } = dashboard
  const rows = dashboard.statsClasses
    .map(item => ({ ...item, all: item.rangeTotal + item.rangeCancelled }))
    .filter(item => item.all > 0)
    .sort((left, right) => right.all - left.all || left.className.localeCompare(right.className, 'vi'))

  return (
    <DashboardWidget
      className="tdash-chart tdash-chart--sessions"
      title={`Buổi học theo lớp · ${periodLabel}`}
      subtitle="Sắp theo tổng số buổi"
      extra={(
        <ul className="tdash-legend" aria-label="Chú giải">
          {series.map(item => <li key={item.key}><i style={{ background: item.color }} />{item.label}</li>)}
        </ul>
      )}
      loading={stats.isLoading}
      error={stats.isError ? 'Không tải được thống kê buổi học' : null}
      onRetry={() => void stats.refetch()}
    >
      {rows.length === 0 ? <WidgetEmpty>Không có buổi học trong kỳ này.</WidgetEmpty> : (
        <ResponsiveContainer width="100%" height={Math.max(160, rows.length * 42 + 40)}>
          <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 56, left: 4, bottom: 4 }}>
            <CartesianGrid horizontal={false} stroke="var(--tdash-grid)" />
            <XAxis type="number" allowDecimals={false} domain={[0, 'auto']} tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
            <YAxis type="category" dataKey="className" width={120} tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
            <Tooltip {...chartTooltipStyle} cursor={{ fill: 'rgb(15 23 42 / 0.04)' }} formatter={(value, name) => [`${value} buổi`, name]} />
            {series.map((item, index) => (
              <Bar key={item.key} dataKey={item.key} name={item.label} stackId="sessions" fill={item.color} maxBarSize={22}>
                <LabelList
                  dataKey={item.key}
                  position="center"
                  fill={item.text}
                  fontSize={11}
                  formatter={(value: unknown) => Number(value) > 0 ? String(value) : ''}
                />
                {index === series.length - 1 ? (
                  <LabelList dataKey="all" position="right" fill="var(--tc-muted)" fontSize={12} formatter={(value: unknown) => `${value} buổi`} />
                ) : null}
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
    </DashboardWidget>
  )
}
