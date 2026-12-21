import type { ReactNode } from 'react'
import { CalendarOutlined, CheckCircleFilled, RightOutlined, TrophyOutlined } from '@ant-design/icons'
import { Empty, Progress, Tag } from 'antd'
import { useMyScheduleClasses } from '@/features/schedules/hooks/useSchedules'
import type { LearningPathSummary } from '../../../types/learningPathApi.types'
import { formatShortDate } from '../../../utils/learningPathPresentation'
import '../../../pages/learning-path-student-list.css'

interface Props {
  paths: LearningPathSummary[]
  studentName: string
  onOpen: (pathId: string) => void
  header?: ReactNode
}

function daysLeft(endDate: string | null, today = new Date()): number | null {
  if (!endDate) return null
  const [y, m, d] = endDate.split('-').map(Number)
  const end = Date.UTC(y, m - 1, d)
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((end - now) / 86_400_000)
}

/** Groups paths for the list page: still running first (most behind on time first), then finished. Exported for tests. */
export function groupStudentPaths(paths: LearningPathSummary[]) {
  const running = paths
    .filter((p) => p.status === 'PUBLISHED')
    .sort((a, b) => (a.endDate ?? '9999').localeCompare(b.endDate ?? '9999'))
  const finished = paths
    .filter((p) => p.status !== 'PUBLISHED')
    .sort((a, b) => (b.endDate ?? '').localeCompare(a.endDate ?? ''))
  return { running, finished }
}

/** Shown when the student has more than one path: one card per path instead of a cramped row of tabs. */
export function StudentPathList({ paths, studentName, onOpen, header }: Props) {
  const classes = useMyScheduleClasses()
  const classOf = new Map((classes.data ?? []).map((c) => [c.classId, c]))
  const { running, finished } = groupStudentPaths(paths)

  const card = (p: LearningPathSummary) => {
    const cls = classOf.get(p.classId)
    const left = daysLeft(p.endDate)
    const done = p.status !== 'PUBLISHED'
    return (
      <li key={p.learningPathId}>
        <button type="button" className={`slpl-card${done ? ' is-done' : ''}`} onClick={() => onOpen(p.learningPathId)}>
          <span className="slpl-card-top">
            <span className="slpl-subject">{cls ? [cls.subjectName, cls.className].filter(Boolean).join(' · ') : 'Lộ trình'}</span>
            {done ? (
              <Tag icon={<CheckCircleFilled />} color="success">Đã hoàn thành</Tag>
            ) : left !== null && left < 0 ? (
              <Tag color="error">Quá hạn {-left} ngày</Tag>
            ) : left !== null && left <= 3 ? (
              <Tag color="warning">Còn {left} ngày</Tag>
            ) : (
              <Tag color="processing">Đang học</Tag>
            )}
          </span>
          <strong className="slpl-title">{p.title}</strong>
          <span className="slpl-meta">
            <CalendarOutlined /> {formatShortDate(p.startDate)} – {p.endDate ? formatShortDate(p.endDate) : '—'} · {p.weeks} tuần
          </span>
          <span className="slpl-progress">
            <Progress percent={Math.round(p.progressPercent)} size="small" showInfo={false} strokeColor={done ? '#16a34a' : undefined} />
            <span>
              {p.completedActivities}/{p.totalActivities} nhiệm vụ
            </span>
          </span>
          <span className="slpl-foot">
            <span>
              <TrophyOutlined /> {p.earnedXp} XP
            </span>
            <span className="slpl-open">
              {done ? 'Xem lại' : p.completedActivities === 0 ? 'Bắt đầu' : 'Học tiếp'} <RightOutlined />
            </span>
          </span>
        </button>
      </li>
    )
  }

  return (
    <div className="slpl">
      {header ?? (
        <header className="slpl-head">
          <h1>Lộ trình của {studentName}</h1>
          <p>
            Em có {paths.length} lộ trình. Chọn một lộ trình để mở bản đồ học tập.
          </p>
        </header>
      )}
      {paths.length === 0 ? (
        <Empty description="Thầy/cô chưa giao lộ trình nào cho em." />
      ) : (
        <>
          {running.length > 0 && (
            <section aria-labelledby="slpl-running">
              <h2 id="slpl-running">Đang học ({running.length})</h2>
              <ul className="slpl-grid">{running.map(card)}</ul>
            </section>
          )}
          {finished.length > 0 && (
            <section aria-labelledby="slpl-finished">
              <h2 id="slpl-finished">Đã xong ({finished.length})</h2>
              <ul className="slpl-grid">{finished.map(card)}</ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
