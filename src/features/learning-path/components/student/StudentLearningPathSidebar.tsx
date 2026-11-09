import { GamificationIcon } from '@/shared/components/gamification'
import type { StudentLearningPathModalType } from '../../hooks/useStudentLearningPath'
import type { StudentLearningPathState } from '../../types/studentLearningPath.types'

interface StudentLearningPathSidebarProps {
  state: StudentLearningPathState
  onOpenModal: (modal: Exclude<StudentLearningPathModalType, null>) => void
}

export function StudentLearningPathSidebar({
  state,
  onOpenModal,
}: StudentLearningPathSidebarProps) {
  return (
    <aside className="slp-sidebar">
      {/* 1. Mục tiêu của bạn */}
      <section className="slp-card">
        <div className="slp-goal-card">
          <div className="slp-goal-card__icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="5" />
              <circle cx="12" cy="12" r="1.5" fill="currentColor" />
              <path d="m16 8 5-5" />
            </svg>
          </div>
          <div className="slp-goal-card__info">
            <span className="slp-goal-card__label">Mục tiêu của bạn</span>
            <strong className="slp-goal-card__score">
              {state.targetScore} <small>/ {state.targetScoreMax}</small>
            </strong>
            <span className="slp-goal-card__sub">{state.targetSummary}</span>
          </div>
          <button
            type="button"
            className="slp-goal-card__btn"
            onClick={() => onOpenModal('goal')}
          >
            Xem chi tiết
          </button>
        </div>
      </section>

      {/* 2. Điểm cần cải thiện */}
      <section className="slp-card slp-card--rose">
        <div className="slp-section-head">
          <div className="slp-section-head__left">
            <span className="slp-section-icon slp-section-icon--rose" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <rect x="4" y="12" width="4" height="8" rx="1" />
                <rect x="10" y="6" width="4" height="14" rx="1" />
                <rect x="16" y="9" width="4" height="11" rx="1" />
              </svg>
            </span>
            <h2>Điểm cần cải thiện</h2>
          </div>
        </div>
        <ul className="slp-trait-list">
          {state.weaknesses.map((item) => (
            <li key={item} className="slp-trait-item slp-trait-item--rose">
              <span className="slp-trait-item__dot slp-trait-item__dot--rose" aria-hidden="true">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 3. Điểm mạnh */}
      <section className="slp-card">
        <div className="slp-section-head">
          <div className="slp-section-head__left">
            <span className="slp-section-icon slp-section-icon--green" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </span>
            <h2>Điểm mạnh</h2>
          </div>
        </div>
        <ul className="slp-trait-list">
          {state.strengths.map((item) => (
            <li key={item} className="slp-trait-item slp-trait-item--green">
              <span className="slp-trait-item__dot slp-trait-item__dot--green" aria-hidden="true">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 4. Thành tích của bạn */}
      <section className="slp-card">
        <div className="slp-section-head">
          <div className="slp-section-head__left">
            <span className="slp-section-icon slp-section-icon--amber" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </span>
            <h2>Thành tích của bạn</h2>
          </div>
          <button
            type="button"
            className="slp-pill-link"
            onClick={() => onOpenModal('rewards')}
          >
            Xem tất cả
          </button>
        </div>

        <div className="slp-achievements-grid">
          <div
            className="slp-achievement-box"
            onClick={() => onOpenModal('rewards')}
            role="button"
            tabIndex={0}
          >
            <GamificationIcon type="streak" size="sm" glow />
            <strong>{state.streakDays} ngày</strong>
            <span>Chuỗi học liên tiếp</span>
          </div>

          <div
            className="slp-achievement-box"
            onClick={() => onOpenModal('rewards')}
            role="button"
            tabIndex={0}
          >
            <GamificationIcon type="medal" size="sm" glow />
            <strong>
              {state.completedStagesCount}/{state.totalStagesCount}
            </strong>
            <span>Giai đoạn hoàn thành</span>
          </div>

          <div
            className="slp-achievement-box"
            onClick={() => onOpenModal('rewards')}
            role="button"
            tabIndex={0}
          >
            <GamificationIcon type="chest" size="sm" glow />
            <strong>{state.rewardsReceivedCount}</strong>
            <span>Phần thưởng đã nhận</span>
          </div>
        </div>
      </section>

      {/* 5. Phần thưởng lộ trình */}
      <section className="slp-card">
        <div className="slp-section-head">
          <div className="slp-section-head__left">
            <span className="slp-section-icon slp-section-icon--amber" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
              </svg>
            </span>
            <h2>Phần thưởng lộ trình</h2>
          </div>
          <button
            type="button"
            className="slp-pill-link"
            onClick={() => onOpenModal('rewards')}
          >
            Xem chi tiết
          </button>
        </div>

        <div
          className="slp-reward-banner"
          onClick={() => onOpenModal('rewards')}
          role="button"
          tabIndex={0}
        >
          <div className="slp-reward-banner__chest">
            <GamificationIcon type="chest" size="md" glow />
          </div>
          <div className="slp-reward-banner__text">
            <strong>Chinh phục hành trình</strong>
            <p>
              Hoàn thành tất cả {state.tasksTotal} nhiệm vụ để nhận huy hiệu đặc biệt và mở rương báu
            </p>
          </div>
        </div>
      </section>
    </aside>
  )
}

