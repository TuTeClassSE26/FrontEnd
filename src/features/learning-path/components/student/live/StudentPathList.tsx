import { useState, type ReactNode } from 'react'
import { ArrowRightOutlined, CalendarOutlined, CheckOutlined, ClockCircleOutlined } from '@ant-design/icons'
import { Empty } from 'antd'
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

type PathTab = 'running' | 'finished'

const PAGE_SIZE = 5

function daysLeft(endDate: string | null, today = new Date()): number | null {
  if (!endDate) return null
  const [y, m, d] = endDate.split('-').map(Number)
  const end = Date.UTC(y, m - 1, d)
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((end - now) / 86_400_000)
}

/** Extracts an optional "Bài N" prefix and "· và M bài khác" suffix so the card can style each part like the design. */
function splitPathTitle(rawTitle: string): { lessonBadge: string | null; mainTitle: string; suffix: string | null } {
  let working = rawTitle.trim()
  let lessonBadge: string | null = null

  const lessonMatch = working.match(/^(Bài\s+\d+)\s*[:·\-–—]\s*(.+)$/i)
  if (lessonMatch) {
    lessonBadge = lessonMatch[1].replace(/\s+/g, ' ')
    working = lessonMatch[2].trim()
  }

  let suffix: string | null = null
  const suffixMatch = working.match(/^(.+?)(\s*·\s*và\s+\d+\s+bài\s+khác)$/i)
  if (suffixMatch) {
    working = suffixMatch[1].trim()
    suffix = suffixMatch[2]
  }

  return { lessonBadge, mainTitle: working, suffix }
}

function formatClassLabel(cls: { subjectName?: string | null; className?: string | null } | undefined): string {
  if (!cls) return 'Lộ trình'
  const subject = cls.subjectName?.trim() ?? ''
  const name = cls.className?.trim() ?? ''
  if (subject && name) {
    if (name.toLocaleLowerCase('vi').includes(subject.toLocaleLowerCase('vi'))) return name
    return `${subject} · ${name}`
  }
  return name || subject || 'Lộ trình'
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

/** Tabbed horizontal list of learning paths shown before opening one on the map. */
export function StudentPathList({ paths, studentName, onOpen, header }: Props) {
  const classes = useMyScheduleClasses()
  const classOf = new Map((classes.data ?? []).map((c) => [c.classId, c]))
  const { running, finished } = groupStudentPaths(paths)

  const [tab, setTab] = useState<PathTab>(() => (running.length > 0 ? 'running' : 'finished'))
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const activeTab: PathTab =
    tab === 'running' && running.length === 0 && finished.length > 0
      ? 'finished'
      : tab === 'finished' && finished.length === 0 && running.length > 0
        ? 'running'
        : tab

  const activeList = activeTab === 'running' ? running : finished
  const shown = activeList.slice(0, visibleCount)
  const remaining = Math.max(0, activeList.length - shown.length)

  const switchTab = (next: PathTab) => {
    setTab(next)
    setVisibleCount(PAGE_SIZE)
  }

  const renderRunningCard = (p: LearningPathSummary) => {
    const cls = classOf.get(p.classId)
    const left = daysLeft(p.endDate)
    const percent = Math.max(0, Math.min(100, Math.round(p.progressPercent)))
    const { lessonBadge, mainTitle, suffix } = splitPathTitle(p.title)
    const isStart = p.completedActivities === 0
    const isOverdue = left !== null && left < 0

    return (
      <li key={p.learningPathId}>
        <button type="button" className="slpl-row" onClick={() => onOpen(p.learningPathId)}>
          <span className="slpl-row-main">
            <span className="slpl-row-chips">
              <span className="slpl-subject">{formatClassLabel(cls)}</span>
              {lessonBadge && <span className="slpl-badge slpl-badge--lesson">{lessonBadge}</span>}
              {isOverdue ? (
                <span className="slpl-badge slpl-badge--overdue">
                  <ClockCircleOutlined /> Quá hạn {-left} ngày
                </span>
              ) : left !== null ? (
                <span className="slpl-badge slpl-badge--upcoming">
                  <ClockCircleOutlined /> {left === 0 ? 'Hôm nay' : `Còn ${left} ngày`}
                </span>
              ) : (
                <span className="slpl-badge slpl-badge--upcoming">
                  <ClockCircleOutlined /> Đang học
                </span>
              )}
            </span>

            <span className="slpl-row-title">
              <strong>{mainTitle}</strong>
              {suffix && <span className="slpl-row-suffix">{suffix}</span>}
            </span>

            <span className="slpl-row-meta">
              <CalendarOutlined /> {formatShortDate(p.startDate)} – {p.endDate ? formatShortDate(p.endDate) : '—'} · {p.weeks} tuần
            </span>
          </span>

          <span className="slpl-row-progress">
            <span className="slpl-row-progress-top">
              <span className="slpl-row-missions">
                {p.completedActivities}/{p.totalActivities} nhiệm vụ
              </span>
              <span className="slpl-row-xp">{p.earnedXp} XP</span>
            </span>
            <span className="slpl-bar" aria-hidden="true">
              <span className="slpl-bar-fill" style={{ width: `${percent}%` }} />
            </span>
          </span>

          <span className="slpl-cta slpl-cta--primary">
            {isStart ? 'Bắt đầu' : 'Học tiếp'} <ArrowRightOutlined />
          </span>
        </button>
      </li>
    )
  }

  const renderFinishedCard = (p: LearningPathSummary) => {
    const cls = classOf.get(p.classId)

    return (
      <li key={p.learningPathId}>
        <button type="button" className="slpl-row slpl-row--done" onClick={() => onOpen(p.learningPathId)}>
          <span className="slpl-done-icon" aria-hidden="true">
            <CheckOutlined />
          </span>

          <span className="slpl-row-main">
            <span className="slpl-subject">{formatClassLabel(cls)}</span>
            <span className="slpl-row-title slpl-row-title--done">
              <strong>{p.title}</strong>
            </span>
            <span className="slpl-row-meta">
              {formatShortDate(p.startDate)} – {p.endDate ? formatShortDate(p.endDate) : '—'} · {p.weeks} tuần
            </span>
          </span>

          <span className="slpl-done-stats">
            <span className="slpl-row-missions">
              {p.completedActivities}/{p.totalActivities} nhiệm vụ
            </span>
            <span className="slpl-row-xp">{p.earnedXp} XP</span>
          </span>

          <span className="slpl-cta slpl-cta--outline">
            Xem lại <ArrowRightOutlined />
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
          <p>Em có {paths.length} lộ trình. Chọn một lộ trình để mở bản đồ học tập.</p>
        </header>
      )}

      {paths.length === 0 ? (
        <Empty description="Thầy/cô chưa giao lộ trình nào cho em." />
      ) : (
        <>
          <div className="slpl-tabs" role="tablist" aria-label="Trạng thái lộ trình">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'running'}
              className={`slpl-tab slpl-tab--running${activeTab === 'running' ? ' is-active' : ''}`}
              onClick={() => switchTab('running')}
            >
              <span>Đang học</span>
              <span className="slpl-tab-count slpl-tab-count--running">{running.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'finished'}
              className={`slpl-tab slpl-tab--finished${activeTab === 'finished' ? ' is-active' : ''}`}
              onClick={() => switchTab('finished')}
            >
              <span>Đã xong</span>
              <span className="slpl-tab-count slpl-tab-count--finished">{finished.length}</span>
            </button>
          </div>

          <section aria-live="polite" className="slpl-panel">
            {shown.length === 0 ? (
              <Empty
                description={
                  activeTab === 'running'
                    ? 'Em hiện không có lộ trình nào đang học.'
                    : 'Em chưa hoàn thành lộ trình nào.'
                }
              />
            ) : (
              <ul className="slpl-list">
                {shown.map(activeTab === 'running' ? renderRunningCard : renderFinishedCard)}
              </ul>
            )}

            {remaining > 0 && (
              <div className="slpl-more">
                <button
                  type="button"
                  className="slpl-more-btn"
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                >
                  Xem thêm {remaining} lộ trình
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
