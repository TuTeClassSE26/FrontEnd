import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AchievementMedalBadge,
  GAMIFICATION_ASSETS,
  GamificationIcon,
  RewardChestVisual,
  StreakFireBadge,
} from '@/shared/components/gamification'
import { ROUTES } from '@/shared/constants/routes'
import {
  initialStudentLearningPathState,
  loadStudentLearningPathState,
  saveStudentLearningPathState,
} from '../data/studentLearningPathData'
import type { StudentLearningPathState, StudentLearningStage } from '../types/studentLearningPath.types'
import './student-learning-path.css'

export default function StudentLearningPathPage() {
  const navigate = useNavigate()
  const [state, setState] = useState<StudentLearningPathState>(loadStudentLearningPathState)
  const [activeModal, setActiveModal] = useState<'tasks' | 'rewards' | null>(null)

  const selectedStage: StudentLearningStage =
    state.stages.find((s) => s.id === state.selectedStageId) ?? state.stages[0]

  const nextTask =
    selectedStage.tasks.find((t) => !t.completed) ?? selectedStage.tasks[selectedStage.tasks.length - 1]

  const stageProgressPercent =
    selectedStage.totalCount > 0
      ? Math.round((selectedStage.completedCount / selectedStage.totalCount) * 100)
      : 0

  function updateState(next: StudentLearningPathState) {
    setState(next)
    saveStudentLearningPathState(next)
  }

  function handleSelectStage(stageId: number) {
    updateState({
      ...state,
      selectedStageId: stageId,
    })
  }

  function handleToggleTaskComplete(stageId: number, taskId: string) {
    const nextStages = state.stages.map((stage) => {
      if (stage.id !== stageId) return stage
      const updatedTasks = stage.tasks.map((task) =>
        task.id === taskId
          ? { ...task, completed: !task.completed, score: !task.completed ? '9,0/10' : undefined }
          : task,
      )
      const completedCount = updatedTasks.filter((t) => t.completed).length
      const isStageDone = completedCount >= stage.totalCount
      return {
        ...stage,
        tasks: updatedTasks,
        completedCount,
        variant: isStageDone ? ('completed' as const) : stage.variant,
      }
    })

    const totalTasks = nextStages.reduce((sum, s) => sum + s.totalCount, 0)
    const completedTasks = nextStages.reduce((sum, s) => sum + s.completedCount, 0)
    const overallProgressPercent = Math.round((completedTasks / totalTasks) * 100)
    const earnedMedalsCount = nextStages.filter((s) => s.completedCount >= s.totalCount).length
    const chestUnlocked = earnedMedalsCount === nextStages.length

    updateState({
      ...state,
      stages: nextStages,
      completedTasksTotal: completedTasks,
      tasksTotal: totalTasks,
      overallProgressPercent,
      earnedMedalsCount: Math.max(2, earnedMedalsCount),
      chestUnlocked,
    })
  }

  function handleResetDemo() {
    updateState(initialStudentLearningPathState)
    setActiveModal(null)
  }

  return (
    <div className="slp-page">
      <div className="slp-container">
        {/* Top Header & 3 KPI Cards */}
        <header className="slp-header">
          <div className="slp-header__brand">
            <div className="slp-header__icon-box" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
              </svg>
            </div>
            <div className="slp-header__title-group">
              <h1>{state.title}</h1>
              <div className="slp-header__subtitle">
                <span className="slp-header__subtitle-item">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                    <path d="M6 12v5c3 3 9 3 12 0v-5" />
                  </svg>
                  {state.subjectName}
                </span>
                <span className="slp-header__dot">•</span>
                <span>{state.durationSummary}</span>
                <div className="slp-header__gamification-pills">
                  <StreakFireBadge
                    days={state.streakDays}
                    label="ngày học"
                    onClick={() => setActiveModal('rewards')}
                  />
                  <AchievementMedalBadge
                    count={state.earnedMedalsCount}
                    label="huân chương"
                    onClick={() => setActiveModal('rewards')}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="slp-kpis">
            {/* KPI 1: Tiến độ toàn lộ trình */}
            <article className="slp-kpi-card">
              <div className="slp-kpi-card__icon slp-kpi-card__icon--blue" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 3v18h18" />
                  <rect x="7" y="12" width="3" height="6" rx="0.5" fill="currentColor" />
                  <rect x="12" y="9" width="3" height="9" rx="0.5" fill="currentColor" />
                  <rect x="17" y="6" width="3" height="12" rx="0.5" fill="currentColor" />
                  <path d="m6 9 5-4 4 2 5-4" />
                </svg>
              </div>
              <div className="slp-kpi-card__body">
                <span className="slp-kpi-card__label">Tiến độ toàn lộ trình</span>
                <strong className="slp-kpi-card__value slp-kpi-card__value--blue">
                  {state.overallProgressPercent}%
                </strong>
                <div className="slp-kpi-card__progress-track" aria-hidden="true">
                  <div
                    className="slp-kpi-card__progress-fill"
                    style={{ width: `${state.overallProgressPercent}%` }}
                  />
                </div>
                <p className="slp-kpi-card__sub">
                  Đã hoàn thành {state.completedTasksTotal}/{state.tasksTotal} nhiệm vụ
                </p>
              </div>
            </article>

            {/* KPI 2: Nhiệm vụ đã hoàn thành */}
            <article className="slp-kpi-card">
              <div className="slp-kpi-card__icon slp-kpi-card__icon--green" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <path d="m9 12 2.2 2.2L15.5 10" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </svg>
              </div>
              <div className="slp-kpi-card__body">
                <span className="slp-kpi-card__label">Nhiệm vụ đã hoàn thành</span>
                <strong className="slp-kpi-card__value slp-kpi-card__value--dark">
                  {state.completedTasksTotal}/{state.tasksTotal}
                </strong>
              </div>
            </article>

            {/* KPI 3: Mục tiêu của bạn */}
            <article className="slp-kpi-card">
              <div className="slp-kpi-card__icon slp-kpi-card__icon--red" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <circle cx="12" cy="12" r="5" />
                  <circle cx="12" cy="12" r="1.5" fill="currentColor" />
                  <path d="m16 8 5-5" />
                </svg>
              </div>
              <div className="slp-kpi-card__body">
                <span className="slp-kpi-card__label">Mục tiêu của bạn</span>
                <strong className="slp-kpi-card__value slp-kpi-card__value--red">
                  {state.targetScore} <span className="slp-kpi-card__value-unit">/ {state.targetScoreMax}</span>
                </strong>
                <p className="slp-kpi-card__sub">{state.targetDescription}</p>
              </div>
            </article>
          </div>
        </header>

        {/* Main 2-Column Content */}
        <div className="slp-main-grid">
          {/* Left Column: Island Map */}
          <section className="slp-map-wrapper" aria-label="Bản đồ lộ trình học tập 8 chặng">
            <img
              src={GAMIFICATION_ASSETS.islandMap}
              alt="Bản đồ hành trình học tập"
              className="slp-map-image"
            />

            {/* Dashed path connecting checkpoints */}
            <svg className="slp-map-paths" viewBox="0 0 1000 640" preserveAspectRatio="none" aria-hidden="true">
              <path
                d="M 190 480 Q 250 430 310 400 T 480 470 Q 520 430 520 380 Q 410 340 300 295 Q 360 250 435 260 Q 515 265 585 280 Q 595 215 575 165"
                fill="none"
                stroke="rgba(255, 255, 255, 0.88)"
                strokeWidth="4"
                strokeDasharray="10 10"
                strokeLinecap="round"
              />
            </svg>

            {/* 8 Stage Checkpoints */}
            {state.stages.map((stage) => {
              const isSelected = stage.id === selectedStage.id
              const isCompleted = stage.variant === 'completed'
              const isActive = stage.variant === 'active'
              return (
                <button
                  key={stage.id}
                  type="button"
                  className={[
                    'slp-stage-node',
                    `slp-stage-node--${stage.variant}`,
                    isSelected ? 'slp-stage-node--selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{
                    left: stage.mapPosition.left,
                    top: stage.mapPosition.top,
                  }}
                  onClick={() => handleSelectStage(stage.id)}
                  aria-label={`Chặng ${stage.id}: ${stage.weekLabel} - ${stage.title}`}
                >
                  {stage.hasTopCheckBadge && (
                    <span className="slp-stage-node__top-check" aria-hidden="true">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}

                  <span className="slp-stage-node__badges">
                    <span className="slp-stage-node__num">{stage.id}</span>
                    <span className="slp-stage-node__status" aria-hidden="true">
                      {isCompleted ? (
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      ) : isActive ? (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                          <polygon points="7 4 20 12 7 20 7 4" />
                        </svg>
                      ) : (
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Z" />
                        </svg>
                      )}
                    </span>
                  </span>

                  <span className="slp-stage-node__card">
                    <span className="slp-stage-node__week">
                      {stage.weekLabel}
                      {isCompleted && <GamificationIcon type="medal" size="xs" />}
                    </span>
                    <span className="slp-stage-node__title">{stage.title}</span>
                  </span>
                </button>
              )
            })}
          </section>

          {/* Right Column: Sidebar */}
          <aside className="slp-sidebar">
            {/* Card 1: Chặng hiện tại */}
            <section className="slp-card">
              <div className="slp-card__header">
                <h2 className="slp-card__header-title">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="#ea580c" aria-hidden="true">
                    <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
                  </svg>
                  Chặng hiện tại
                </h2>
                <span className="slp-card__badge slp-card__badge--orange">
                  {selectedStage.weekLabel}
                </span>
              </div>

              <div className="slp-stage-summary">
                <div className="slp-stage-summary__icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="8" y1="13" x2="16" y2="13" />
                    <line x1="8" y1="17" x2="13" y2="17" />
                  </svg>
                </div>
                <div className="slp-stage-summary__info">
                  <strong>{selectedStage.title}</strong>
                  <span>{selectedStage.dateRange}</span>
                </div>
                {selectedStage.completedCount >= selectedStage.totalCount && (
                  <GamificationIcon type="medal" size="sm" glow />
                )}
              </div>

              <div className="slp-stage-progress">
                <div className="slp-stage-progress__track" aria-hidden="true">
                  <div
                    className="slp-stage-progress__fill"
                    style={{ width: `${stageProgressPercent}%` }}
                  />
                </div>
                <span className="slp-stage-progress__text">
                  {selectedStage.completedCount}/{selectedStage.totalCount} nhiệm vụ
                </span>
              </div>

              <div className="slp-next-task-label">
                <span>Nhiệm vụ tiếp theo</span>
                <button type="button" onClick={() => setActiveModal('tasks')}>
                  Xem tất cả ({selectedStage.totalCount})
                </button>
              </div>

              {nextTask && (
                <button
                  type="button"
                  className="slp-task-card"
                  onClick={() => setActiveModal('tasks')}
                >
                  <div className="slp-task-card__top">
                    <div className="slp-task-card__icon" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="8" y1="13" x2="16" y2="13" />
                        <line x1="8" y1="17" x2="12" y2="17" />
                      </svg>
                    </div>
                    <div className="slp-task-card__meta-wrap">
                      <strong className="slp-task-card__title">{nextTask.title}</strong>
                      <div className="slp-task-card__meta">
                        <span>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                          </svg>
                          {nextTask.subject}
                        </span>
                        <span>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                          </svg>
                          {nextTask.duration}
                        </span>
                      </div>
                    </div>
                    <span className="slp-task-card__chevron" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </span>
                  </div>
                  <p className="slp-task-card__desc">{nextTask.description}</p>
                </button>
              )}

              <button
                type="button"
                className="slp-cta-btn"
                onClick={() => setActiveModal('tasks')}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
                Tiếp tục học
              </button>
            </section>

            {/* Card 2: Phần thưởng lộ trình */}
            <section className="slp-card">
              <div className="slp-card__header">
                <h2 className="slp-card__header-title">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ea580c" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="20 12 20 22 4 22 4 12" />
                    <rect x="2" y="7" width="20" height="5" />
                    <line x1="12" y1="22" x2="12" y2="7" />
                    <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                    <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
                  </svg>
                  Phần thưởng lộ trình
                </h2>
                <span
                  className={`slp-card__badge ${
                    state.chestUnlocked ? 'slp-card__badge--green' : 'slp-card__badge--gray'
                  }`}
                >
                  {state.chestUnlocked ? 'Sẵn sàng mở' : 'Chưa mở'}
                </span>
              </div>

              <div
                className="slp-reward-box"
                onClick={() => setActiveModal('rewards')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setActiveModal('rewards')
                }}
              >
                <RewardChestVisual locked={!state.chestUnlocked} />
                <div className="slp-reward-box__content">
                  <strong>Chinh phục hành trình</strong>
                  <p>
                    Hoàn thành tất cả 8 chặng để nhận huy hiệu đặc biệt và mở rương báu với nhiều phần thưởng hấp dẫn!
                  </p>
                </div>
              </div>
            </section>

            {/* Card 3: Chú thích */}
            <section className="slp-card">
              <h2 className="slp-legend-title">Chú thích</h2>
              <div className="slp-legend-grid">
                <div className="slp-legend-item">
                  <span className="slp-legend-item__dot slp-legend-item__dot--green" aria-hidden="true">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                  <div className="slp-legend-item__text">
                    <strong>Đã hoàn thành</strong>
                    <span>Hoàn thành tất cả nhiệm vụ</span>
                  </div>
                </div>

                <div className="slp-legend-item">
                  <span className="slp-legend-item__dot slp-legend-item__dot--orange" aria-hidden="true">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="7 4 20 12 7 20 7 4" />
                    </svg>
                  </span>
                  <div className="slp-legend-item__text">
                    <strong>Đang học</strong>
                    <span>Chặng hiện tại của bạn</span>
                  </div>
                </div>

                <div className="slp-legend-item">
                  <span className="slp-legend-item__dot slp-legend-item__dot--blue" aria-hidden="true">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Z" />
                    </svg>
                  </span>
                  <div className="slp-legend-item__text">
                    <strong>Chưa mở</strong>
                    <span>Các chặng tiếp theo</span>
                  </div>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>

      {/* Modal 1: Stage Tasks Execution */}
      {activeModal === 'tasks' && (
        <div
          className="slp-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null)
          }}
        >
          <div className="slp-modal" role="dialog" aria-modal="true" aria-labelledby="slp-tasks-modal-title">
            <div className="slp-modal__head">
              <div>
                <span className="slp-card__badge slp-card__badge--orange">
                  Chặng {selectedStage.id} · {selectedStage.weekLabel}
                </span>
                <h3 id="slp-tasks-modal-title">{selectedStage.title}</h3>
              </div>
              <button
                type="button"
                className="slp-modal__close"
                onClick={() => setActiveModal(null)}
                aria-label="Đóng"
              >
                ×
              </button>
            </div>

            <div className="slp-modal-task-list">
              {selectedStage.tasks.map((task) => (
                <div
                  key={task.id}
                  className={`slp-modal-task-item ${task.completed ? 'slp-modal-task-item--done' : ''}`.trim()}
                >
                  <div className="slp-modal-task-item__info">
                    <strong>{task.title}</strong>
                    <p>{task.description}</p>
                    <small>
                      {task.subject} · {task.duration}
                      {task.score ? ` · Điểm đạt: ${task.score}` : ''}
                    </small>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button
                      type="button"
                      className={`slp-modal-task-btn ${
                        task.completed ? 'slp-modal-task-btn--done' : 'slp-modal-task-btn--start'
                      }`}
                      onClick={() => handleToggleTaskComplete(selectedStage.id, task.id)}
                    >
                      {task.completed ? '✓ Đã xong' : 'Hoàn thành ngay'}
                    </button>
                    {!task.completed && (
                      <button
                        type="button"
                        className="slp-modal-task-btn"
                        style={{ background: '#f1f5f9', color: '#1e293b' }}
                        onClick={() => navigate(ROUTES.studentAssignments)}
                      >
                        Vào bài tập →
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Gamification Rewards, Streak & Medals */}
      {activeModal === 'rewards' && (
        <div
          className="slp-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null)
          }}
        >
          <div className="slp-modal" role="dialog" aria-modal="true" aria-labelledby="slp-rewards-modal-title">
            <div className="slp-modal__head">
              <div>
                <span className="slp-card__badge slp-card__badge--orange">KHO THÀNH TỰU & PHẦN THƯỞNG</span>
                <h3 id="slp-rewards-modal-title">Huy hiệu & Rương báu Hành trình</h3>
              </div>
              <button
                type="button"
                className="slp-modal__close"
                onClick={() => setActiveModal(null)}
                aria-label="Đóng"
              >
                ×
              </button>
            </div>

            <div className="slp-reward-showcase">
              <div className="slp-reward-showcase__card">
                <GamificationIcon type="streak" size="lg" glow interactive />
                <strong>{state.streakDays} Ngày liên tiếp</strong>
                <span>Chuỗi học tập bền bỉ</span>
              </div>
              <div className="slp-reward-showcase__card">
                <GamificationIcon type="medal" size="lg" glow interactive />
                <strong>{state.earnedMedalsCount}/8 Huân chương</strong>
                <span>Hoàn thành các chặng</span>
              </div>
              <div className="slp-reward-showcase__card">
                <GamificationIcon type="chest" size="lg" glow interactive />
                <strong>{state.chestUnlocked ? 'Đã mở khóa' : 'Đang khóa'}</strong>
                <span>Rương báu 8 chặng</span>
              </div>
            </div>

            <h4 style={{ margin: '0 0 10px', fontSize: 14, color: '#162b4d' }}>
              Bộ sưu tập Huân chương theo Chặng
            </h4>
            <div className="slp-medals-grid">
              {state.stages.map((stage) => {
                const achieved = stage.completedCount >= stage.totalCount || stage.variant === 'completed'
                return (
                  <div key={stage.id} className="slp-medal-row">
                    <GamificationIcon type="medal" size="md" glow={achieved} grayscale={!achieved} />
                    <div>
                      <strong>{stage.rewardMedalTitle}</strong>
                      <small>
                        Chặng {stage.id} ({stage.weekLabel}) · {achieved ? 'Đã đạt' : 'Chưa đạt'}
                      </small>
                    </div>
                  </div>
                )
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18 }}>
              <button
                type="button"
                className="slp-modal-task-btn"
                style={{ background: '#f1f5f9', color: '#475569' }}
                onClick={handleResetDemo}
              >
                Đặt lại dữ liệu mẫu
              </button>
              <button
                type="button"
                className="slp-modal-task-btn slp-modal-task-btn--start"
                onClick={() => setActiveModal(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

