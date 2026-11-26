import { useEffect, useRef, type ReactNode } from 'react'
import { CalendarOutlined, CheckSquareOutlined, DollarOutlined, PieChartOutlined } from '@ant-design/icons'
import type { TeacherDashboardSection } from '../../types/teacherDashboard.types'

const items: { id: TeacherDashboardSection; label: string; icon: ReactNode }[] = [
  { id: 'overview', label: 'Tổng quan', icon: <PieChartOutlined /> },
  { id: 'sessions', label: 'Lớp & buổi học', icon: <CalendarOutlined /> },
  { id: 'tuition', label: 'Học phí', icon: <DollarOutlined /> },
  { id: 'tasks', label: 'Việc cần xử lý', icon: <CheckSquareOutlined /> },
]

interface TeacherDashboardSidebarProps {
  section: TeacherDashboardSection
  /** Classes with pending work, shown as a badge on "Việc cần xử lý". */
  taskCount: number
  onSection: (section: TeacherDashboardSection) => void
}

export function TeacherDashboardSidebar({ section, taskCount, onSection }: TeacherDashboardSidebarProps) {
  const activeRef = useRef<HTMLButtonElement>(null)

  // On narrow screens the sidebar becomes a scrolling tab row; keep the chosen tab visible.
  useEffect(() => {
    activeRef.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [section, taskCount])

  return (
    <aside className="teacher-dashboard-sidebar" aria-label="Mục của dashboard">
      {items.map(item => (
        <button
          key={item.id}
          ref={item.id === section ? activeRef : undefined}
          type="button"
          className={item.id === section ? 'is-active' : undefined}
          aria-current={item.id === section ? 'page' : undefined}
          onClick={() => onSection(item.id)}
        >
          {item.icon}
          <span>{item.label}</span>
          {item.id === 'tasks' && taskCount > 0 ? (
            <b className="teacher-dashboard-sidebar__badge" aria-label={`${taskCount} lớp có việc cần xử lý`}>{taskCount}</b>
          ) : null}
        </button>
      ))}
    </aside>
  )
}
