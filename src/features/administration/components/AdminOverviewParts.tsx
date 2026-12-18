import { ArrowDownOutlined, ArrowUpOutlined, CheckCircleFilled, RightOutlined } from '@ant-design/icons'
import { Link } from 'react-router-dom'
import type { AdminUserGrowthPoint } from '../types/admin.types'

/** Percentage change against the previous period; null when there is nothing to compare with. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null
  return Math.round(((current - previous) / previous) * 100)
}

/** Users who registered in the last month of the cumulative growth series, and in the month before it. */
export function newUsersByMonth(growth: AdminUserGrowthPoint[]): { current: number; previous: number } {
  const total = (point?: AdminUserGrowthPoint) => (point ? point.teachers + point.students : 0)
  const last = growth.length - 1
  return {
    current: total(growth[last]) - total(growth[last - 1]),
    previous: total(growth[last - 1]) - total(growth[last - 2]),
  }
}

export function Delta({ current, previous, label = 'so với tháng trước' }: { current: number; previous: number; label?: string }) {
  const change = percentChange(current, previous)
  if (change === null) return <span className="admin-delta admin-delta--new">Mới phát sinh</span>
  if (change === 0) return <span className="admin-delta">Không đổi {label}</span>
  const up = change > 0
  return (
    <span className={`admin-delta ${up ? 'admin-delta--up' : 'admin-delta--down'}`}>
      {up ? <ArrowUpOutlined /> : <ArrowDownOutlined />} {Math.abs(change)}% {label}
    </span>
  )
}

export interface AdminTask { key: string; count: number; title: string; hint: string; to: string }

/** One slim strip: lists only items that need action, or a single "all clear" line, so the page below never shifts much. */
export function AdminTaskQueue({ tasks }: { tasks: AdminTask[] }) {
  const open = tasks.filter((task) => task.count > 0)
  if (open.length === 0) {
    return <p className="admin-taskbar admin-taskbar--clear" aria-label="Việc cần xử lý"><CheckCircleFilled /> Không có việc nào đang chờ. Hệ thống ổn.</p>
  }
  return (
    <section className="admin-taskbar" aria-label="Việc cần xử lý">
      <span className="admin-taskbar__label">Cần xử lý</span>
      <ul>
        {open.map((task) => (
          <li key={task.key}>
            <Link to={task.to} title={task.hint}>
              <span className="admin-taskbar__count">{task.count}</span>
              <b>{task.title}</b>
              <RightOutlined />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
