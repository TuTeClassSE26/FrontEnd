import { ClockCircleOutlined, WarningFilled } from '@ant-design/icons'
import type { Draft } from '../types/learningPath.types'
import { overloadedSessions, planDateRange, topicCoverage, weekdayName } from '../utils/planMetrics'

interface Props {
  draft: Draft
  onJumpToOverload: (week: number) => void
  /** Opens the same student-profile panel step 2 uses. */
  onOpenProfile?: () => void
}

/** Small summary of what step 2 decided about time, plus warnings only when the plan drifts from it. */
export function LearningPathScheduleNote({ draft, onJumpToOverload, onOpenProfile }: Props) {
  const sessions = draft.lessons.filter(item => item.selected).reduce((sum, item) => sum + item.sessions, 0)
  const expected = draft.weeks * draft.weekdays.length
  const diff = sessions - expected
  const coverage = topicCoverage(draft)
  const overloaded = overloadedSessions(draft)
  const range = planDateRange(draft.start, draft.weeks, draft.weekdays)

  return (
    <div className="lp-bp-note">
      <dl>
        <div>
          <dt>Dự kiến</dt>
          <dd>{range ? `${range.first} → ${range.last}` : 'Chưa chọn thứ học'}</dd>
        </div>
        <div>
          <dt>Thứ học</dt>
          <dd>{draft.weekdays.map(weekdayName).join(', ') || '—'}</dd>
        </div>
        <div>
          <dt>Số tuần</dt>
          <dd>{draft.weeks} tuần</dd>
        </div>
        <div>
          <dt>Số buổi</dt>
          <dd>{expected} buổi</dd>
        </div>
        <div>
          <dt>Mỗi buổi</dt>
          <dd>{draft.sessionMinutes} phút</dd>
        </div>
      </dl>
      {(diff !== 0 || coverage.covered !== coverage.total || overloaded.length > 0) && (
        <div className="lp-bp-note-warnings">
          {diff !== 0 && (
            <span className="lp-bp-chip is-warn">
              <WarningFilled aria-hidden="true" />
              Đang có {sessions} buổi ({diff > 0 ? `nhiều hơn ${diff}` : `ít hơn ${-diff}`})
            </span>
          )}
          {coverage.covered !== coverage.total && (
            <span className="lp-bp-chip is-warn">
              <WarningFilled aria-hidden="true" />
              Phủ {coverage.covered}/{coverage.total} topic
            </span>
          )}
          {overloaded.length > 0 && (
            <button
              type="button"
              className="lp-bp-chip is-warn is-button"
              onClick={() => onJumpToOverload(overloaded[0].lesson.week)}
            >
              <ClockCircleOutlined aria-hidden="true" />
              {overloaded.length} buổi vượt giờ
            </button>
          )}
        </div>
      )}
      {onOpenProfile && (
        <button type="button" className="lp-qp-detail" onClick={onOpenProfile}>
          Xem hồ sơ năng lực học sinh <span aria-hidden="true">→</span>
        </button>
      )}
    </div>
  )
}
