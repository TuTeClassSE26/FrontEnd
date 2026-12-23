import { GamificationIcon } from '@/shared/components/gamification'
import type { StudentLearningPathState } from '../../types/studentLearningPath.types'

interface StudentLearningPathHeaderProps {
  state: StudentLearningPathState
  onBack?: () => void
}

export function StudentLearningPathHeader({ state, onBack }: StudentLearningPathHeaderProps) {
  const ringRadius = 19
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset =
    ringCircumference -
    (Math.min(100, Math.max(0, state.overallProgressPercent)) / 100) * ringCircumference

  const backIcon = (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  )

  return (
    <header className="slp-header">
      <div className="slp-header__brand">
        {onBack ? (
          <button
            type="button"
            className="slp-header__icon-box slp-header__back-btn"
            onClick={onBack}
            aria-label="Quay lại danh sách lộ trình"
            title="Quay lại danh sách lộ trình"
          >
            {backIcon}
          </button>
        ) : (
          <div className="slp-header__icon-box" aria-hidden="true">
            {backIcon}
          </div>
        )}
        <div className="slp-header__title-group">
          <h1>{state.title}</h1>
          <div className="slp-header__subtitle">
            <span>{state.subjectName}</span>
            <span className="slp-header__dot">•</span>
            <span>{state.durationSummary}</span>
          </div>
        </div>
      </div>

      <div className="slp-kpis">
        {/* KPI 1: Tiến độ toàn lộ trình */}
        <article className="slp-kpi-card">
          <div className="slp-kpi-ring" aria-hidden="true">
            <svg viewBox="0 0 48 48">
              <circle cx="24" cy="24" r={ringRadius} fill="none" stroke="#e2e8f0" strokeWidth="4.5" />
              <circle
                cx="24"
                cy="24"
                r={ringRadius}
                fill="none"
                stroke="#2563eb"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <span className="slp-kpi-ring__value">{state.overallProgressPercent}%</span>
          </div>
          <div className="slp-kpi-card__body">
            <span className="slp-kpi-card__label">Tiến độ toàn lộ trình</span>
            <strong className="slp-kpi-card__value">
              {state.completedTasksTotal}/{state.tasksTotal} nhiệm vụ
            </strong>
            <div className="slp-kpi-card__progress-track" aria-hidden="true">
              <div
                className="slp-kpi-card__progress-fill"
                style={{ width: `${state.overallProgressPercent}%` }}
              />
            </div>
          </div>
        </article>

        {/* KPI 2: Chuỗi học liên tiếp */}
        <article className="slp-kpi-card">
          <div className="slp-kpi-card__icon-circle slp-kpi-card__icon-circle--orange">
            <GamificationIcon type="streak" size="sm" glow />
          </div>
          <div className="slp-kpi-card__body">
            <span className="slp-kpi-card__label">Chuỗi học liên tiếp</span>
            <strong className="slp-kpi-card__value">{state.streakDays} ngày</strong>
          </div>
        </article>

        {/* KPI 3: Điểm mục tiêu */}
        <article className="slp-kpi-card">
          <div className="slp-kpi-card__icon-circle slp-kpi-card__icon-circle--amber" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#f59e0b">
              <path d="M18 4V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v1H3a1 1 0 0 0-1 1v2a5 5 0 0 0 4.3 4.95A6.01 6.01 0 0 0 11 15.9V19H8a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2h-3v-3.1a6.01 6.01 0 0 0 4.7-3.95A5 5 0 0 0 22 7V5a1 1 0 0 0-1-1h-3ZM4 7V6h2v3.8A3 3 0 0 1 4 7Zm16 0a3 3 0 0 1-2 2.8V6h2v1Z" />
            </svg>
          </div>
          <div className="slp-kpi-card__body">
            <span className="slp-kpi-card__label">Điểm mục tiêu</span>
            <strong className="slp-kpi-card__value slp-kpi-card__value--gold">
              {state.targetScore} / {state.targetScoreMax}
            </strong>
            <p className="slp-kpi-card__sub">{state.targetScoreProgressText}</p>
          </div>
        </article>

        {/* KPI 4: Thời gian còn lại */}
        <article className="slp-kpi-card">
          <div className="slp-kpi-card__icon-circle slp-kpi-card__icon-circle--blue" aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="3" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
              <path d="M12 14v4" />
            </svg>
          </div>
          <div className="slp-kpi-card__body">
            <span className="slp-kpi-card__label">Thời gian còn lại</span>
            <strong className="slp-kpi-card__value">{state.remainingWeeksLabel}</strong>
            <p className="slp-kpi-card__sub">{state.remainingDateRange}</p>
          </div>
        </article>
      </div>
    </header>
  )
}

