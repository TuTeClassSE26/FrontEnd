import { useMemo, useState, type ReactNode } from 'react'
import {
  AimOutlined,
  ApartmentOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  EditOutlined,
  EyeOutlined,
  FlagOutlined,
  FormOutlined,
  LockOutlined,
  MoreOutlined,
  ReadOutlined,
  TrophyOutlined,
  UnorderedListOutlined,
  WarningFilled,
} from '@ant-design/icons'
import { Button, Dropdown, Progress, Tag, Tooltip } from 'antd'
import type { ActivityKind, LearningActivity, LearningPathDetail, LearningSession, LearningStage } from '../../types/learningPathApi.types'
import {
  formatPercent,
  formatShortDate,
  isFinished,
  kindLabel,
  levelLabel,
  strategyColor,
  strategyLabel,
} from '../../utils/learningPathPresentation'

const kindIcon: Record<ActivityKind, ReactNode> = {
  FLASHCARD: <ReadOutlined />,
  MATCHING: <ApartmentOutlined />,
  QUIZ: <FormOutlined />,
  CHECKPOINT: <FlagOutlined />,
  PRE_TEST: <AimOutlined />,
  FINAL_TEST: <TrophyOutlined />,
}

const weekdayShort = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
/** Kinds whose items the teacher can open and change: questions (quiz and tests), cards (flashcard), pairs (matching). */
const QUESTION_KINDS: ActivityKind[] = ['QUIZ', 'CHECKPOINT', 'PRE_TEST', 'FINAL_TEST', 'FLASHCARD', 'MATCHING']

const manageTitle = (kind: ActivityKind) =>
  kind === 'FLASHCARD'
    ? 'Xem, sửa, bỏ thẻ hoặc thêm thẻ từ Kho thẻ'
    : kind === 'MATCHING'
      ? 'Xem, sửa, bỏ cặp hoặc thêm cặp từ Kho thẻ'
      : 'Xem, đổi, bỏ câu hoặc thêm câu từ kho đề'

interface WeekSession {
  session: LearningSession
  stage: LearningStage
}

export interface PlanWeek {
  week: number
  start: string
  end: string
  sessions: WeekSession[]
  activities: LearningActivity[]
  finished: number
  missing: number
  minutes: number
  /** Lesson / test names of the week, in order, without repeats. */
  topics: string[]
  hasCurrent: boolean
}

function addDays(isoDate: string, days: number) {
  const [y, m, d] = isoDate.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d + days))
  return date.toISOString().slice(0, 10)
}

function weekdayOf(isoDate: string) {
  const [y, m, d] = isoDate.split('-').map(Number)
  return weekdayShort[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
}

function itemUnit(kind: ActivityKind) {
  if (kind === 'FLASHCARD') return 'thẻ'
  if (kind === 'MATCHING') return 'cặp'
  return 'câu'
}

/** Groups the plan by calendar week (weekIndex of each session). Pure, exported for tests. */
export function groupPlanByWeek(detail: LearningPathDetail): PlanWeek[] {
  const weeks = new Map<number, WeekSession[]>()
  for (const stage of [...detail.stages].sort((a, b) => a.orderIndex - b.orderIndex))
    for (const session of [...stage.sessions].sort((a, b) => a.orderIndex - b.orderIndex)) {
      const list = weeks.get(session.weekIndex) ?? []
      list.push({ session, stage })
      weeks.set(session.weekIndex, list)
    }

  return [...weeks.entries()]
    .sort(([a], [b]) => a - b)
    .map(([week, sessions]) => {
      sessions.sort((a, b) => a.session.scheduledDate.localeCompare(b.session.scheduledDate) || a.session.orderIndex - b.session.orderIndex)
      const activities = sessions.flatMap((s) => [...s.session.activities].sort((a, b) => a.orderIndex - b.orderIndex))
      const start = addDays(detail.summary.startDate, (week - 1) * 7)
      return {
        week,
        start,
        end: addDays(start, 6),
        sessions,
        activities,
        finished: activities.filter(isFinished).length,
        missing: activities.reduce((sum, a) => sum + a.missingItemCount, 0),
        minutes: sessions.reduce((sum, s) => sum + s.session.minutes, 0),
        topics: [...new Set(sessions.map((s) => s.stage.title))],
        hasCurrent: activities.some((a) => a.status === 'AVAILABLE'),
      }
    })
}

export type PlanMode = 'track' | 'edit'

interface Props {
  detail: LearningPathDetail
  /** track = the student's progress, read only; edit = change what the student has not started. */
  mode: PlanMode
  onPreview: (activity: LearningActivity) => void
  onEdit: (activity: LearningActivity) => void
  onQuestions: (activity: LearningActivity) => void
}

/** "Kế hoạch" tab: week rail on the left, the chosen week's sessions and tasks on the right. */
export function TeacherLearningPathPlan({ detail, mode, onPreview, onEdit, onQuestions }: Props) {
  const weeks = useMemo(() => groupPlanByWeek(detail), [detail])
  const defaultWeek = (weeks.find((w) => w.hasCurrent) ?? weeks[0])?.week ?? 1
  const [chosen, setChosen] = useState<number | null>(null)
  const current = weeks.find((w) => w.week === (chosen ?? defaultWeek)) ?? weeks[0]
  const running = detail.summary.status !== 'DRAFT'
  // Progress is shown only while tracking; editing shows what is missing and what is locked.
  const started = running && mode === 'track'
  const editable = mode === 'edit' && (detail.summary.status === 'DRAFT' || detail.summary.status === 'PUBLISHED')

  if (!current) return <p className="lp-live-muted">Lộ trình chưa có buổi học nào.</p>

  return (
    <div className="lp-plan">
      <nav className="lp-plan-rail" aria-label="Các tuần của lộ trình">
        {weeks.map((w) => {
          const percent = w.activities.length ? Math.round((w.finished / w.activities.length) * 100) : 0
          const active = w.week === current.week
          return (
            <button
              key={w.week}
              type="button"
              className={`lp-plan-week${active ? ' is-active' : ''}`}
              aria-current={active ? 'true' : undefined}
              onClick={() => setChosen(w.week)}
            >
              <span className="lp-plan-week-top">
                <b>Tuần {w.week}</b>
                {!started && w.missing > 0 ? (
                  <Tooltip title={`Thiếu ${w.missing} câu hỏi`}>
                    <WarningFilled className="lp-plan-warn" aria-label={`Thiếu ${w.missing} câu`} />
                  </Tooltip>
                ) : started && w.finished === w.activities.length && w.activities.length > 0 ? (
                  <CheckCircleFilled className="lp-plan-ok" aria-label="Đã hoàn thành" />
                ) : running && w.hasCurrent ? (
                  <span className="lp-plan-now">Đang học</span>
                ) : null}
              </span>
              <span className="lp-live-muted">
                {formatShortDate(w.start)} – {formatShortDate(w.end)}
              </span>
              <span className="lp-plan-week-topic">{w.topics.join(' · ')}</span>
              {started && <Progress percent={percent} size="small" showInfo={false} />}
            </button>
          )
        })}
      </nav>

      <section className="lp-plan-main" aria-labelledby="lp-plan-week-title">
        <header className="lp-plan-head">
          <span className="lp-live-eyebrow">
            Tuần {current.week} · {formatShortDate(current.start)} – {formatShortDate(current.end)}
          </span>
          <h4 id="lp-plan-week-title">{current.topics.join(' · ')}</h4>
          <p className="lp-plan-facts" aria-label="Tóm tắt tuần">
            <span>{current.sessions.length} buổi</span>
            <span>{current.activities.length} nhiệm vụ</span>
            <span>{current.minutes} phút</span>
            {started ? (
              <span>
                Đã xong {current.finished}/{current.activities.length}
              </span>
            ) : (
              current.missing > 0 && <span className="is-warn">Thiếu {current.missing} câu</span>
            )}
          </p>
        </header>

        <ol className="lp-plan-sessions">
          {current.sessions.map(({ session, stage }) => (
            <li key={session.sessionId} className="lp-plan-session">
              <div className="lp-plan-date" aria-hidden="true">
                <span>{weekdayOf(session.scheduledDate)}</span>
                <b>{formatShortDate(session.scheduledDate)}</b>
              </div>
              <div className="lp-plan-session-body">
                <div className="lp-plan-session-head">
                  <div className="lp-mgr-stack">
                    <b className="lp-plan-session-title">{session.title}</b>
                    {session.goal && <span className="lp-live-muted">{session.goal}</span>}
                  </div>
                  <span className="lp-live-tags">
                    <Tag color={strategyColor[stage.strategy]}>{strategyLabel[stage.strategy]}</Tag>
                    <span className="lp-live-muted">
                      <ClockCircleOutlined /> {session.minutes} phút
                    </span>
                  </span>
                </div>
                <ul className="lp-plan-tasks">
                  {session.activities.map((activity) => (
                    <PlanTask
                      key={activity.activityId}
                      activity={activity}
                      lesson={stage.title}
                      started={started}
                      editable={editable}
                      onPreview={onPreview}
                      onEdit={onEdit}
                      onQuestions={onQuestions}
                    />
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

function PlanTask({
  activity,
  lesson,
  started,
  editable,
  onPreview,
  onEdit,
  onQuestions,
}: {
  activity: LearningActivity
  /** Name of the lesson the task belongs to; the week and session already show it, so the task title drops it. */
  lesson: string
  started: boolean
  editable: boolean
  onPreview: (activity: LearningActivity) => void
  onEdit: (activity: LearningActivity) => void
  onQuestions: (activity: LearningActivity) => void
}) {
  const untouched = activity.attemptCount === 0 && !isFinished(activity)
  const have = activity.requestedItemCount - activity.missingItemCount
  const failed = activity.status === 'COMPLETED' && activity.passed === false
  const state = !started
    ? null
    : activity.status === 'COMPLETED'
      ? failed
        ? { tone: 'error', label: `Chưa đạt · ${formatPercent(activity.bestScorePercent)}` }
        : { tone: 'success', label: activity.bestScorePercent !== null ? `Đã xong · ${formatPercent(activity.bestScorePercent)}` : 'Đã xong' }
      : activity.status === 'SKIPPED'
        ? { tone: 'default', label: 'Được miễn' }
        : activity.status === 'AVAILABLE'
          ? { tone: 'processing', label: activity.attemptCount > 0 ? `Đang làm · lần ${activity.attemptCount}` : 'Đang mở' }
          : { tone: 'default', label: 'Chưa mở' }

  return (
    <li className={`lp-plan-task is-${activity.status.toLowerCase()}${failed ? ' is-failed' : ''}`}>
      <span className={`lp-plan-kind is-${activity.kind.toLowerCase()}`} aria-hidden="true">
        {activity.status === 'LOCKED' && started ? <LockOutlined /> : kindIcon[activity.kind]}
      </span>
      <div className="lp-plan-task-main">
        <span className="lp-plan-task-title">{activity.title.endsWith(`: ${lesson}`) ? activity.title.slice(0, -lesson.length - 2) : activity.title}</span>
        <span className="lp-live-activity-meta">
          {activity.isChallenge && (
            <Tooltip title="Câu Vận dụng khó, không gợi ý, không chặn. Học sinh đạt bài kiểm tra trước vẫn làm phần này.">
              <Tag color="magenta">Thử thách</Tag>
            </Tooltip>
          )}
          {activity.canTestOut && (
            <Tooltip title="Đạt ngưỡng thì bỏ qua phần luyện tập của bài, vào thẳng phần Thử thách.">
              <Tag color="purple">Kiểm tra trước</Tag>
            </Tooltip>
          )}
          <span>{kindLabel[activity.kind]}</span>
          {activity.targetLevel && <span>{levelLabel[activity.targetLevel]}</span>}
          <span>
            {have}/{activity.requestedItemCount} {itemUnit(activity.kind)}
          </span>
          {activity.passThresholdPercent > 0 && <span>Qua ≥ {activity.passThresholdPercent}%</span>}
          <span>{activity.estimatedMinutes} phút</span>
        </span>
      </div>
      <span className="lp-plan-task-state">
        {activity.missingItemCount > 0 && !started &&
          (editable && untouched && QUESTION_KINDS.includes(activity.kind) ? (
            <Tag color="warning" className="lp-plan-tag-link" onClick={() => onQuestions(activity)}>
              Thiếu {activity.missingItemCount} {itemUnit(activity.kind)} · bổ sung
            </Tag>
          ) : (
            <Tag color="warning">Thiếu {activity.missingItemCount} {itemUnit(activity.kind)}</Tag>
          ))}
        {editable && !untouched && (
          <Tooltip title="Học sinh đã làm nhiệm vụ này nên không sửa được nữa.">
            <Tag icon={<LockOutlined />}>Đã làm · khoá</Tag>
          </Tooltip>
        )}
        {state && <Tag color={state.tone}>{state.label}</Tag>}
      </span>
      <span className="lp-live-activity-tools">
        <Tooltip title="Xem nội dung và xem trước như học sinh">
          <Button size="small" type="text" icon={<EyeOutlined />} aria-label="Xem trước" onClick={() => onPreview(activity)} />
        </Tooltip>
        {editable && untouched && (
<<<<<<< HEAD
          <Tooltip title="Sửa tên, hướng dẫn, ngưỡng qua, số lần làm">
            <Button size="small" type="text" icon={<EditOutlined />} aria-label="Sửa hoạt động" onClick={() => onEdit(activity)} />
          </Tooltip>
        )}
        {editable && untouched && QUESTION_KINDS.includes(activity.kind) && (
          <Tooltip title={manageTitle(activity.kind)}>
            <Button
              size="small"
              type="text"
              icon={<UnorderedListOutlined />}
              aria-label={activity.kind === 'FLASHCARD' ? 'Quản lý thẻ' : activity.kind === 'MATCHING' ? 'Quản lý cặp nối' : 'Quản lý câu hỏi'}
              onClick={() => onQuestions(activity)}
            />
          </Tooltip>
=======
          <Dropdown
            trigger={['click']}
            menu={{
              items: [
                { key: 'edit', icon: <EditOutlined />, label: 'Sửa tên, hướng dẫn, ngưỡng qua' },
                ...(QUESTION_KINDS.includes(activity.kind) ? [{ key: 'questions', icon: <UnorderedListOutlined />, label: 'Quản lý câu hỏi' }] : []),
              ],
              onClick: ({ key }) => (key === 'edit' ? onEdit(activity) : onQuestions(activity)),
            }}
          >
            <Button size="small" type="text" icon={<MoreOutlined />} aria-label="Thao tác với nhiệm vụ" />
          </Dropdown>
>>>>>>> 8bb424145514f94d458df628e71be6b2585ad3b1
        )}
      </span>
    </li>
  )
}
