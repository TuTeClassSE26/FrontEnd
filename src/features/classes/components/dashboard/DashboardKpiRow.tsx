import type { ReactNode } from 'react'
import { Skeleton } from 'antd'
import { ArrowDownOutlined, ArrowUpOutlined, CheckSquareOutlined, ExclamationOutlined } from '@ant-design/icons'
import { Link } from 'react-router-dom'
import { money } from '@/features/tuition'
import { teacherTuitionPath } from '@/shared/constants/routes'
import { statusPalette } from '@/shared/utils/chartTheme'
import type { TeacherDashboardData } from '../../hooks/useTeacherDashboard'
import { compactMoney, percentOf, type DashboardTask } from '../../utils/teacherDashboard.utils'
import { taskLabels } from './dashboardTasks'

interface DashboardKpiRowProps {
  dashboard: TeacherDashboardData
  periodLabel: string
  previousLabel: string
  classId: string | null
}

export function DashboardKpiRow({ dashboard, periodLabel, previousLabel, classId }: DashboardKpiRowProps) {
  const { stats, tuition, tuitionSummary: fee, overdue, tasks } = dashboard
  const summary = classSummary(dashboard.statsClasses)
  const sessions = dashboard.statsClasses.reduce(
    (sum, item) => ({
      total: sum.total + item.rangeTotal,
      taught: sum.taught + item.rangeTaught,
      upcoming: sum.upcoming + item.rangeUpcoming,
      cancelled: sum.cancelled + item.rangeCancelled,
    }),
    { total: 0, taught: 0, upcoming: 0, cancelled: 0 },
  )
  const taskTotal = tasks.reduce((sum, task) => sum + task.count, 0)
  const tasksPartial = tuition.isError || dashboard.assignments.isError

  return (
    <div className="tdash-kpis">
      <Kpi label="Lớp đang dạy" loading={stats.isLoading} error={stats.isError}>
        <strong className="tdash-kpi__value">{summary.active}<small> lớp</small></strong>
        <p>
          {dashboard.classes.isSuccess ? `${dashboard.activeStudentCount} học sinh` : 'Chưa tải được sĩ số'}
          {summary.completed > 0 ? ` · ${summary.completed} lớp đã kết thúc` : ''}
          {summary.draft > 0 ? ` · ${summary.draft} nháp` : ''}
        </p>
      </Kpi>

      <Kpi label={`Buổi học · ${periodLabel}`} loading={stats.isLoading} error={stats.isError}>
        <strong className="tdash-kpi__value">{sessions.taught}<small> / {sessions.total} buổi đã dạy</small></strong>
        <StackBar
          label={`${sessions.taught} đã dạy, ${sessions.upcoming} sắp tới, ${sessions.cancelled} đã hủy`}
          parts={[
            { value: sessions.taught, color: statusPalette.done },
            { value: sessions.upcoming, color: statusPalette.upcoming },
            { value: sessions.cancelled, color: statusPalette.neutral },
          ]}
        />
        <p>{sessions.upcoming} sắp tới · {sessions.cancelled} buổi đã hủy</p>
      </Kpi>

      <Kpi label={`Học phí đã thu · ${periodLabel}`} loading={tuition.isLoading} error={tuition.isError}>
        <strong className="tdash-kpi__value" title={money(fee.collected)}>
          {compactMoney(fee.collected)}<small> / {compactMoney(fee.expected)} dự kiến</small>
        </strong>
        <StackBar
          label={`Đã thu ${fee.percent}%`}
          parts={[
            { value: fee.collected, color: statusPalette.done },
            { value: fee.pending, color: statusPalette.pending },
            { value: Math.max(0, fee.expected - fee.collected - fee.pending), color: statusPalette.neutral },
          ]}
        />
        <p>
          {fee.expected > 0 ? `Đạt ${fee.percent}%` : 'Chưa có hóa đơn phát hành'}
          {fee.changePercent != null ? (
            <span className={`tdash-change ${fee.changePercent >= 0 ? 'is-up' : 'is-down'}`}>
              {' · '}{fee.changePercent >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
              {' '}{Math.abs(fee.changePercent)}% so với cùng kỳ {previousLabel}
            </span>
          ) : null}
        </p>
      </Kpi>

      <Kpi
        label="Học phí quá hạn"
        icon={<ExclamationOutlined />}
        tone={overdue.amount > 0 ? 'critical' : undefined}
        loading={tuition.isLoading}
        error={tuition.isError}
        to={overdue.amount > 0 ? teacherTuitionPath(singleClass(classId, [...overdue.byClass.keys()])) : undefined}
      >
        <strong className="tdash-kpi__value" title={money(overdue.amount)}>{overdue.amount > 0 ? compactMoney(overdue.amount) : '0đ'}</strong>
        <p>
          {overdue.invoiceCount > 0
            ? `${overdue.invoiceCount} hóa đơn · ${overdue.classCount} lớp · lâu nhất ${overdue.oldestDays} ngày`
            : 'Không có hóa đơn quá hạn'}
        </p>
      </Kpi>

      <Kpi
        label="Việc cần xử lý"
        icon={<CheckSquareOutlined />}
        tone={taskTotal > 0 ? 'warning' : undefined}
        loading={tuition.isLoading && dashboard.classes.isLoading}
        error={false}
        to="#tdash-tasks"
      >
        <strong className="tdash-kpi__value">{taskTotal}<small> việc</small></strong>
        <p>{taskTotal > 0 ? taskBreakdown(tasks) : 'Không có việc tồn đọng'}{tasksPartial ? ' · thiếu một phần số liệu' : ''}</p>
      </Kpi>
    </div>
  )
}

function singleClass(classId: string | null, classIds: string[]) {
  return classId ?? (classIds.length === 1 ? classIds[0] : undefined)
}

function classSummary(classes: readonly { status: string }[]) {
  return {
    active: classes.filter(item => item.status === 'Active').length,
    completed: classes.filter(item => item.status === 'Completed').length,
    draft: classes.filter(item => item.status === 'Draft').length,
  }
}

function taskBreakdown(tasks: readonly DashboardTask[]) {
  return tasks.map(task => `${task.count} ${taskLabels[task.kind].short}`).join(' · ')
}

function Kpi({ label, icon, tone, loading, error, to, children }: {
  label: string
  icon?: ReactNode
  tone?: 'critical' | 'warning'
  loading: boolean
  error: boolean
  to?: string
  children: ReactNode
}) {
  const body = (
    <>
      <span className="tdash-kpi__label">{icon ? <i className="tdash-kpi__icon" aria-hidden>{icon}</i> : null}{label}</span>
      {loading ? <Skeleton active title={false} paragraph={{ rows: 2 }} />
        : error ? <p className="tdash-kpi__error">Không tải được số liệu</p>
          : children}
    </>
  )
  const className = `tdash-kpi${tone ? ` is-${tone}` : ''}`
  if (to && !loading && !error) {
    return to.startsWith('#')
      ? <a className={`${className} is-link`} href={to}>{body}</a>
      : <Link className={`${className} is-link`} to={to}>{body}</Link>
  }
  return <article className={className}>{body}</article>
}

/** Thanh tiến độ mảnh nhiều đoạn; nhãn đọc được cho trình đọc màn hình. */
export function StackBar({ parts, label, className }: { parts: { value: number; color: string }[]; label: string; className?: string }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0)
  return (
    <div className={`tdash-stackbar${className ? ` ${className}` : ''}`} role="img" aria-label={label}>
      {total > 0 ? parts.map((part, index) => part.value > 0 ? (
        <span key={index} style={{ width: `${percentOf(part.value, total)}%`, background: part.color }} />
      ) : null) : null}
    </div>
  )
}
