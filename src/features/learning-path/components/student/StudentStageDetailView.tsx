import { useEffect, useState } from 'react'
import {
  GAMIFICATION_ASSETS,
  GamificationIcon,
  TaskPedestal,
} from '@/shared/components/gamification'
import {
  getTaskStatus,
  type StudentLearningPathFlow,
} from '../../hooks/useStudentLearningPath'
import type { StudentStageTask } from '../../types/studentLearningPath.types'
import { clampPage, PAGE_SIZE, pageCount, pageOfIndex, pageSlice } from '../../utils/pagination'
import type { StudentGameKey } from './StudentGameSwitcher'
import { StudentPager } from './StudentPager'

interface StudentStageDetailViewProps {
  flow: StudentLearningPathFlow
  onNavigateAssignments: () => void
}

const TRAIL_POSITIONS: Array<{ left: string; top: string }> = [
  { left: '12.5%', top: '76%' },
  { left: '31%', top: '68%' },
  { left: '48.5%', top: '49%' },
  { left: '66.5%', top: '45%' },
]

export function StudentStageDetailView({
  flow,
  onNavigateAssignments,
}: StudentStageDetailViewProps) {
  const {
    state,
    selectedStage,
    currentTask,
    selectTask,
    openFlashcardLesson,
    openMatchingExercise,
    openFillBlankExercise,
    openBingoExercise,
    openQuizExercise,
    taskPopupOpen,
    setTaskPopupOpen,
    closeTaskPopup,
    carouselStart,
    shiftCarousel,
    selectStage,
    backToOverview,
    toggleTaskComplete,
    setActiveModal,
  } = flow

  const visibleStages = state.stages.slice(carouselStart, carouselStart + PAGE_SIZE)

  // Tasks beyond the 4 spots of the trail go to the next pages; follow the current task when it changes.
  const taskPages = pageCount(selectedStage.tasks.length)
  const currentTaskIndex = selectedStage.tasks.findIndex((task) => task.id === currentTask.id)
  const [pickedTaskPage, setPickedTaskPage] = useState(() =>
    pageOfIndex(currentTaskIndex, selectedStage.tasks.length),
  )
  useEffect(() => {
    setPickedTaskPage(pageOfIndex(currentTaskIndex, selectedStage.tasks.length))
  }, [selectedStage.id, currentTaskIndex, selectedStage.tasks.length])
  const taskPage = clampPage(pickedTaskPage, selectedStage.tasks.length)
  const taskPageStart = taskPage * PAGE_SIZE
  const isStageCompleted = selectedStage.completedCount >= selectedStage.totalCount
  const isStageActiveOrDone =
    selectedStage.id === 1 || selectedStage.completedCount > 0 || isStageCompleted

  const displayedTaskCount =
    selectedStage.completedCount === 1 && !isStageCompleted
      ? 2
      : selectedStage.completedCount
  const stageProgressPercent =
    selectedStage.totalCount > 0
      ? Math.round((displayedTaskCount / selectedStage.totalCount) * 100)
      : 0

  const upcomingTasks = selectedStage.tasks
    .map((task, index) => ({
      task,
      index,
      status: getTaskStatus(selectedStage, index),
    }))
    .filter((item) => item.index >= 2)

  return (
    <div className="slp-detail">
      {/* 1. Top Greeting & 3 KPI Banner */}
      <section className="slp-detail-hero">
        <div className="slp-detail-hero__greeting">
          <div className="slp-detail-hero__boy-wrap" aria-hidden="true">
            <img
              src={GAMIFICATION_ASSETS.studentHeroBoy}
              alt=""
              className="slp-detail-hero__boy-img"
            />
          </div>
          <div className="slp-detail-hero__text">
            <button type="button" className="slp-back-map-btn" onClick={backToOverview}>
              ← Bản đồ tổng quan
            </button>
            <h1>Chào bạn, {state.studentName}!</h1>
            <p>Cùng hoàn thành lộ trình học tập để đạt mục tiêu nhé!</p>
          </div>
        </div>

        <div className="slp-detail-hero__kpis">
          {/* KPI 1: Mục tiêu của bạn */}
          <article
            className="slp-detail-kpi slp-detail-kpi--clickable"
            onClick={() => setActiveModal('goal')}
          >
            <div className="slp-detail-kpi__icon slp-detail-kpi__icon--amber" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="#f59e0b">
                <path d="M18 4V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v1H3a1 1 0 0 0-1 1v2a5 5 0 0 0 4.3 4.95A6.01 6.01 0 0 0 11 15.9V19H8a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2h-3v-3.1a6.01 6.01 0 0 0 4.7-3.95A5 5 0 0 0 22 7V5a1 1 0 0 0-1-1h-3ZM4 7V6h2v3.8A3 3 0 0 1 4 7Zm16 0a3 3 0 0 1-2 2.8V6h2v1Z" />
              </svg>
            </div>
            <div className="slp-detail-kpi__body">
              <span className="slp-detail-kpi__label">Mục tiêu của bạn</span>
              <strong className="slp-detail-kpi__value slp-detail-kpi__value--amber">
                {state.targetScore} / {state.targetScoreMax}
              </strong>
              <small className="slp-detail-kpi__sub">{state.subjectName}</small>
            </div>
          </article>

          {/* KPI 2: Thời gian còn lại */}
          <article className="slp-detail-kpi">
            <div className="slp-detail-kpi__icon slp-detail-kpi__icon--blue" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="3" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </div>
            <div className="slp-detail-kpi__body">
              <span className="slp-detail-kpi__label">Thời gian còn lại</span>
              <strong className="slp-detail-kpi__value">{flow.live ? state.remainingWeeksLabel : '8 tuần'}</strong>
              <small className="slp-detail-kpi__sub">{state.fullDateRange}</small>
            </div>
          </article>

          {/* KPI 3: Tiến độ tổng thể */}
          <article className="slp-detail-kpi">
            <div className="slp-detail-kpi__icon slp-detail-kpi__icon--rose">
              <GamificationIcon type="badge-perfect-score" size="sm" />
            </div>
            <div className="slp-detail-kpi__body">
              <span className="slp-detail-kpi__label">Tiến độ tổng thể</span>
              <strong className="slp-detail-kpi__value">{state.overallProgressPercent}%</strong>
              <div className="slp-detail-kpi__progress" aria-hidden="true">
                <div
                  className="slp-detail-kpi__progress-fill"
                  style={{ width: `${state.overallProgressPercent}%` }}
                />
              </div>
              <small className="slp-detail-kpi__sub">
                Đã hoàn thành {state.completedTasksTotal}/{state.tasksTotal} nhiệm vụ
              </small>
            </div>
          </article>
        </div>
      </section>

      {/* 2. Horizontal Stage Switcher Carousel */}
      <section className="slp-stage-carousel" aria-label="Danh sách các tuần trong lộ trình">
        <button
          type="button"
          className="slp-stage-carousel__arrow"
          onClick={() => shiftCarousel('prev')}
          disabled={carouselStart <= 0}
          aria-label="Tuần trước"
        >
          ‹
        </button>

        <div className="slp-stage-carousel__track">
          {visibleStages.map((stage) => {
            const isCurrent = stage.id === selectedStage.id
            const isDone = stage.completedCount >= stage.totalCount
            return (
              <button
                key={stage.id}
                type="button"
                className={[
                  'slp-stage-tab',
                  isCurrent ? 'slp-stage-tab--selected' : '',
                  isDone && !isCurrent ? 'slp-stage-tab--done' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => selectStage(stage)}
              >
                <span className="slp-stage-tab__left-col">
                  <span
                    className={[
                      'slp-stage-tab__num',
                      isCurrent
                        ? 'slp-stage-tab__num--active'
                        : isDone
                          ? 'slp-stage-tab__num--completed'
                          : 'slp-stage-tab__num--locked',
                    ].join(' ')}
                  >
                    {stage.id}
                  </span>
                  {isCurrent && <span className="slp-stage-tab__stem" aria-hidden="true" />}
                </span>

                <span className="slp-stage-tab__content">
                  <span className="slp-stage-tab__week">{stage.weekLabel}</span>
                  <strong className="slp-stage-tab__title">{stage.title}</strong>
                  {isCurrent && (
                    <span className="slp-stage-tab__pill slp-stage-tab__pill--active">
                      Đang học
                    </span>
                  )}
                  {!isCurrent && isDone && (
                    <span className="slp-stage-tab__pill slp-stage-tab__pill--done">
                      Đã hoàn thành
                    </span>
                  )}
                </span>

                <span className="slp-stage-tab__bottom-pin" aria-hidden="true">
                  {isCurrent ? (
                    <span className="slp-stage-tab__dot" />
                  ) : isDone ? (
                    <span className="slp-stage-tab__dot slp-stage-tab__dot--done" />
                  ) : (
                    <span className="slp-stage-tab__lock">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Z" />
                      </svg>
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>

        <button
          type="button"
          className="slp-stage-carousel__arrow"
          onClick={() => shiftCarousel('next')}
          disabled={carouselStart >= state.stages.length - PAGE_SIZE}
          aria-label="Tuần tiếp theo"
        >
          ›
        </button>
      </section>

      {/* 3. Main 2-Column Stage Trail Map & Current Task Sidebar */}
      <div className="slp-detail-body">
        {/* Left: Trail Map Card */}
        <section className="slp-trail-card" aria-label={`Bản đồ nhiệm vụ ${selectedStage.weekLabel}`}>
          {/* Sky Header Band above the 16:9 Trail Canvas */}
          <div className="slp-trail-topbar">
            <div className="slp-trail-topbar__left">
              <div className="slp-trail-topbar__icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3L1 9l11 6 9-4.91V17h2V9M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82Z" />
                </svg>
              </div>
              <div className="slp-trail-topbar__titles">
                <h2>
                  {selectedStage.weekLabel} <span aria-hidden="true">•</span> {selectedStage.title}
                </h2>
                <span>{selectedStage.dateRange}</span>
              </div>
            </div>

            <div className="slp-trail-topbar__progress">
              <div className="slp-trail-topbar__progress-head">
                <span>Tiến độ tuần</span>
                <strong>
                  {displayedTaskCount}/{selectedStage.totalCount} nhiệm vụ
                </strong>
              </div>
              <div className="slp-trail-topbar__progress-bar" aria-hidden="true">
                <div
                  className="slp-trail-topbar__progress-fill"
                  style={{ width: `${stageProgressPercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="slp-trail-canvas">
            {/* Background Trail Map Image */}
            <img
              src={GAMIFICATION_ASSETS.stageTrailMap}
              alt={`Đường mòn học tập ${selectedStage.weekLabel}`}
              className="slp-trail-bg"
            />

            {/* Wooden Signboard Text Overlay (Left side of Trail Map) */}
            <div className="slp-trail-woodsign" aria-hidden="true">
              <strong>{selectedStage.weekLabel}</strong>
              <span>{selectedStage.title}</span>
            </div>

            {/* Cliff-top Stage Completion Sign & Reused Chest (Right side of Trail Map) */}
            <button
              type="button"
              className="slp-trail-cliff-reward"
              onClick={() => setActiveModal('rewards')}
              title={
                isStageCompleted
                  ? 'Đã hoàn thành tuần học! Nhấn để xem phần thưởng'
                  : `Hoàn thành cả ${selectedStage.totalCount} nhiệm vụ trong tuần để nhận phần thưởng`
              }
            >
              <div className="slp-trail-cliff-sign">
                <strong>Hoàn thành</strong>
                <span>{selectedStage.weekLabel.toLowerCase()}</span>
              </div>
              <div className="slp-trail-cliff-chest">
                <GamificationIcon
                  type="chest"
                  size="lg"
                  glow={isStageActiveOrDone}
                  grayscale={!isStageActiveOrDone}
                  checked={isStageCompleted}
                />
              </div>
            </button>

            {/* Up to 4 Task Pedestal Nodes along the Meadow Path per page */}
            {pageSlice(selectedStage.tasks, taskPage).map((task, slot) => {
              const index = taskPageStart + slot
              const taskStatus = getTaskStatus(selectedStage, index)
              const pos = TRAIL_POSITIONS[slot] ?? TRAIL_POSITIONS[0]
              const isSelectedTask = task.id === currentTask.id

              return (
                <button
                  key={task.id}
                  type="button"
                  className={[
                    'slp-trail-node',
                    `slp-trail-node--${taskStatus}`,
                    isSelectedTask ? 'slp-trail-node--selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{ left: pos.left, top: pos.top }}
                  onClick={() => selectTask(task)}
                >
                  <div className="slp-trail-node__pedestal">
                    <TaskPedestal kind={task.type} status={taskStatus} />
                  </div>

                  <div className="slp-trail-node__card">
                    <div className="slp-trail-node__row">
                      <span className={`slp-trail-node__num slp-trail-node__num--${taskStatus}`}>
                        {index + 1}
                      </span>
                      <span className="slp-trail-node__title">{task.title}</span>
                    </div>
                    {taskStatus === 'active' && (
                      <span className="slp-trail-node__pill slp-trail-node__pill--active">
                        Đang làm
                      </span>
                    )}
                    {taskStatus === 'completed' && isSelectedTask && (
                      <span className="slp-trail-node__pill slp-trail-node__pill--done">
                        Đã xong ✓
                      </span>
                    )}
                  </div>
                </button>
              )
            })}

            <StudentPager
              className="slp-pager--trail"
              total={selectedStage.tasks.length}
              page={taskPage}
              pages={taskPages}
              noun="Nhiệm vụ"
              onChange={(next) => setPickedTaskPage(clampPage(next, selectedStage.tasks.length))}
            />
          </div>
        </section>

        {/* Right: Current Task & Next Tasks */}
        <aside className="slp-detail-sidebar">
          {/* Card 1: Nhiệm vụ hiện tại */}
          <section className="slp-detail-card">
            <div className="slp-detail-card__head">
              <div className="slp-detail-card__head-left">
                <span className="slp-detail-card__badge-icon slp-detail-card__badge-icon--amber" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="3" y="4" width="18" height="18" rx="3" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </span>
                <h3>Nhiệm vụ hiện tại</h3>
              </div>
              <span className="slp-detail-card__week-tag">
                {selectedStage.weekLabel}
              </span>
            </div>

            <div className="slp-current-task-box">
              <div className="slp-current-task-box__top">
                <div
                  className={`slp-current-task-box__icon slp-current-task-box__icon--${currentTask.type}`}
                  aria-hidden="true"
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="8" y1="13" x2="16" y2="13" />
                    <line x1="8" y1="17" x2="12" y2="17" />
                  </svg>
                </div>
                <div className="slp-current-task-box__meta">
                  <h4>{currentTask.title}</h4>
                  <div className="slp-current-task-box__sub">
                    <span>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                      </svg>
                      {currentTask.subject}
                    </span>
                    <span>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="9" />
                        <polyline points="12 7 12 12 15 14" />
                      </svg>
                      {currentTask.duration}
                    </span>
                  </div>
                </div>
              </div>

              <p className="slp-current-task-box__desc">{currentTask.description}</p>

              <div className="slp-current-task-box__criteria">
                <strong>Tiêu chí hoàn thành</strong>
                <ul>
                  {(currentTask.criteria ?? [
                    'Trả lời đủ 10 câu hỏi',
                    'Đạt tối thiểu 80% số câu đúng',
                  ]).map((criterion) => (
                    <li key={criterion}>
                      <span
                        className={`slp-criteria-radio ${
                          currentTask.completed ? 'slp-criteria-radio--done' : ''
                        }`.trim()}
                        aria-hidden="true"
                      >
                        {currentTask.completed ? '✓' : ''}
                      </span>
                      <span>{criterion}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="slp-current-task-box__actions">
                <button
                  type="button"
                  className="slp-primary-cta-btn"
                  onClick={() => setTaskPopupOpen(true)}
                >
                  {flow.live
                    ? currentTask.type === 'exam'
                      ? 'Xem thông tin & Bắt đầu làm bài →'
                      : 'Xem thông tin & Chọn trò chơi →'
                    : currentTask.type === 'lesson'
                      ? 'Xem thông tin & Học Flashcard →'
                      : currentTask.type === 'practice'
                        ? 'Xem thông tin & Điền vào ô trống →'
                        : 'Xem thông tin & Bắt đầu làm bài →'}
                </button>
                {!flow.live && (
                  <>
                <button
                  type="button"
                  className="slp-secondary-toggle-btn"
                  onClick={() => openBingoExercise(selectedStage.tasks[2] ?? currentTask)}
                >
                  🎯 Mở nhiệm vụ Vận dụng Bingo (Hằng đẳng thức) →
                </button>
                <button
                  type="button"
                  className="slp-secondary-toggle-btn"
                  onClick={() => openFillBlankExercise(selectedStage.tasks[3] ?? currentTask)}
                >
                  ✏️ Mở nhiệm vụ Điền vào ô trống (Hằng đẳng thức) →
                </button>
                <button
                  type="button"
                  className="slp-secondary-toggle-btn"
                  onClick={() => openQuizExercise(selectedStage.tasks[2] ?? currentTask)}
                >
                  🎯 Mở nhiệm vụ Quiz trắc nghiệm →
                </button>
                <button
                  type="button"
                  className="slp-secondary-toggle-btn"
                  onClick={() => openMatchingExercise(selectedStage.tasks[1] ?? currentTask)}
                >
                  🧩 Mở nhiệm vụ Nối câu (Công thức & Mô tả) →
                </button>
                <button
                  type="button"
                  className="slp-secondary-toggle-btn"
                  onClick={() => openFlashcardLesson(selectedStage.tasks[0] ?? currentTask)}
                >
                  📘 Mở trang Học lý thuyết - Flashcard (Nhiệm vụ 1) →
                </button>
                <button
                  type="button"
                  className="slp-secondary-toggle-btn"
                  onClick={() => toggleTaskComplete(selectedStage.id, currentTask.id)}
                >
                  {currentTask.completed
                    ? '✓ Đã hoàn thành nhiệm vụ này (Bấm để hoàn tác)'
                    : 'Đánh dấu hoàn thành nhiệm vụ này (Demo mở khóa)'}
                </button>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* Card 2: Nhiệm vụ tiếp theo */}
          <section className="slp-detail-card">
            <div className="slp-detail-card__head">
              <div className="slp-detail-card__head-left">
                <span className="slp-detail-card__badge-icon slp-detail-card__badge-icon--amber" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="3" y="4" width="18" height="18" rx="3" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                </span>
                <h3>Nhiệm vụ tiếp theo</h3>
              </div>
            </div>

            <div className="slp-upcoming-list">
              {upcomingTasks.map(({ task, index, status }) => {
                const isLocked = status === 'locked'
                const isDone = status === 'completed'
                const isSelected = task.id === currentTask.id
                return (
                  <button
                    key={task.id}
                    type="button"
                    className={[
                      'slp-upcoming-item',
                      isSelected ? 'slp-upcoming-item--selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => selectTask(task)}
                  >
                    <span className="slp-upcoming-item__step">{index + 1}</span>
                    <div
                      className={`slp-upcoming-item__icon slp-upcoming-item__icon--${task.type}`}
                      aria-hidden="true"
                    >
                      {task.type === 'video' ? (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                          <rect x="2" y="4" width="20" height="14" rx="2" />
                          <polygon points="10 8 16 11 10 14 10 8" fill="#ffffff" />
                        </svg>
                      ) : (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      )}
                    </div>
                    <div className="slp-upcoming-item__info">
                      <strong>{task.title}</strong>
                      <span>
                        {task.subject} • {task.duration}
                      </span>
                    </div>
                    <span
                      className={[
                        'slp-upcoming-item__status',
                        isDone
                          ? 'slp-upcoming-item__status--completed'
                          : isLocked
                            ? 'slp-upcoming-item__status--locked'
                            : 'slp-upcoming-item__status--active',
                      ].join(' ')}
                    >
                      {isDone ? (
                        'Hoàn thành ✓'
                      ) : isLocked ? (
                        <>
                          Chưa mở{' '}
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Z" />
                          </svg>
                        </>
                      ) : (
                        'Đang làm'
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        </aside>
      </div>

      {/* 4. Bottom Row: Kết quả học tập & Thành tích của bạn */}
      <div className="slp-detail-bottom">
        {/* Bottom-Left: Kết quả học tập của bạn */}
        <section className="slp-card">
          <div className="slp-section-head">
            <div className="slp-section-head__left">
              <span className="slp-section-icon slp-section-icon--amber" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M3 3v18h18" />
                  <path d="m7 14 4-4 4 3 5-6" />
                </svg>
              </span>
              <h2>Kết quả học tập của bạn</h2>
            </div>
            <button
              type="button"
              className="slp-pill-link"
              onClick={() => setActiveModal('goal')}
            >
              Xem chi tiết →
            </button>
          </div>

          <div className="slp-results-grid">
            <article className="slp-result-box slp-result-box--orange">
              <div className="slp-result-box__icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <polyline points="9 12 11 14 15 10" />
                </svg>
              </div>
              <div>
                <strong>{state.averageScore}</strong>
                <span>Điểm trung bình</span>
              </div>
            </article>

            <article className="slp-result-box slp-result-box--blue">
              <div className="slp-result-box__icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <rect x="3" y="3" width="18" height="18" rx="4" />
                  <polyline points="9 12 11 14 15 10" />
                </svg>
              </div>
              <div>
                <strong>
                  {state.completedTasksTotal}/{state.tasksTotal}
                </strong>
                <span>Nhiệm vụ đã hoàn thành</span>
              </div>
            </article>

            <article className="slp-result-box slp-result-box--green">
              <div className="slp-result-box__icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="12" cy="12" r="9" />
                  <polyline points="12 7 12 12 15 14" />
                </svg>
              </div>
              <div>
                <strong>{state.selfStudyHours}</strong>
                <span>Thời gian tự học</span>
              </div>
            </article>

            <article className="slp-result-box slp-result-box--purple">
              <div className="slp-result-box__icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <rect x="3" y="4" width="18" height="18" rx="3" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
              <div>
                <strong>{state.weeksStudied}</strong>
                <span>Tuần đã học</span>
              </div>
            </article>
          </div>
        </section>

        {/* Bottom-Right: Thành tích của bạn (4 Badges with Gray/Color/Checkmark states) */}
        <section className="slp-card">
          <div className="slp-section-head">
            <div className="slp-section-head__left">
              <span className="slp-section-icon slp-section-icon--amber" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="12" cy="8" r="6" />
                  <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
                </svg>
              </span>
              <h2>Thành tích của bạn</h2>
            </div>
            <button
              type="button"
              className="slp-pill-link"
              onClick={() => setActiveModal('rewards')}
            >
              Xem tất cả →
            </button>
          </div>

          <div className="slp-detail-badges-grid">
            {state.achievements.map((ach) => {
              const isLocked = ach.status === 'locked'
              const isCompleted = ach.status === 'completed'
              return (
                <button
                  key={ach.id}
                  type="button"
                  className={[
                    'slp-detail-badge-item',
                    isLocked ? 'slp-detail-badge-item--locked' : 'slp-detail-badge-item--earned',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => setActiveModal('rewards')}
                >
                  <div
                    className={`slp-detail-badge-hex ${
                      isLocked ? 'slp-detail-badge-hex--locked' : 'slp-detail-badge-hex--earned'
                    }`}
                  >
                    <GamificationIcon
                      type={ach.badgeType}
                      size="md"
                      glow={!isLocked}
                      grayscale={isLocked}
                      checked={isCompleted}
                    />
                  </div>
                  <span className="slp-detail-badge-item__title">{ach.title}</span>
                </button>
              )
            })}
          </div>
        </section>
      </div>

      {/* 5. Task Information Popup (Opens when clicking a task on the map) */}
      {taskPopupOpen && (
        <div
          className="slp-task-popup-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Thông tin nhiệm vụ: ${currentTask.title}`}
          onClick={closeTaskPopup}
        >
          <div
            className="slp-task-popup"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="slp-task-popup__header">
              <div className="slp-task-popup__header-left">
                <div
                  className={`slp-current-task-box__icon slp-current-task-box__icon--${currentTask.type}`}
                  aria-hidden="true"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="8" y1="13" x2="16" y2="13" />
                    <line x1="8" y1="17" x2="12" y2="17" />
                  </svg>
                </div>
                <div>
                  <span className="slp-task-popup__badge">
                    {selectedStage.weekLabel} •{' '}
                    {flow.live
                      ? liveTaskTitle(flow, currentTask)
                      : currentTask.type === 'lesson'
                      ? 'Học lý thuyết - Flashcard'
                      : currentTask.type === 'exam'
                        ? 'Trò chơi Nối câu công thức'
                        : currentTask.type === 'practice'
                          ? 'Điền vào ô trống & Đúng/Sai'
                          : 'Video bài giảng'}
                  </span>
                  <h3>{currentTask.title}</h3>
                </div>
              </div>

              <button
                type="button"
                className="slp-task-popup__close"
                onClick={closeTaskPopup}
                aria-label="Đóng thông tin nhiệm vụ"
              >
                ×
              </button>
            </div>

            <p className="slp-task-popup__desc">{currentTask.description}</p>

            {/* Task Info Grid */}
            <div className="slp-task-popup__grid">
              <div className="slp-task-popup__info-item">
                <span>Loại nhiệm vụ</span>
                <strong>
                  {flow.live
                    ? liveTaskLabel(flow, currentTask)
                    : currentTask.type === 'lesson'
                    ? '📘 Học lý thuyết'
                    : currentTask.type === 'exam'
                      ? '🧩 Nối câu công thức'
                      : currentTask.type === 'practice'
                        ? '✏️ Điền vào ô trống'
                        : '🎬 Xem video'}
                </strong>
              </div>
              <div className="slp-task-popup__info-item">
                <span>Thời lượng dự kiến</span>
                <strong>⏱ {currentTask.duration}</strong>
              </div>
              <div className="slp-task-popup__info-item">
                <span>Mức độ</span>
                <strong>📊 Cơ bản - Trọng tâm</strong>
              </div>
              <div className="slp-task-popup__info-item">
                <span>Điểm thưởng</span>
                <strong className="slp-task-popup__xp">⭐ +{currentTask.xpReward ?? 50} XP</strong>
              </div>
            </div>

            {/* Completion Criteria */}
            <div className="slp-task-popup__criteria">
              <strong>Tiêu chí hoàn thành</strong>
              <ul>
                {(currentTask.criteria ?? [
                  'Trả lời tất cả câu hỏi, không được bỏ qua câu',
                  'Đạt tối thiểu 80% số câu đúng theo tiêu chí giáo viên',
                ]).map((criterion) => (
                  <li key={criterion}>
                    <span className="slp-task-popup__check" aria-hidden="true">
                      ✓
                    </span>
                    <span>{criterion}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Direct Fullscreen Action Buttons */}
            <div className="slp-task-popup__actions">
              {flow.live ? (
                <LiveTaskButtons flow={flow} task={currentTask} />
              ) : currentTask.type === 'lesson' ? (
                <>
                  <button
                    type="button"
                    className="slp-task-popup__primary-btn"
                    onClick={() => openFlashcardLesson(currentTask)}
                  >
                    📘 Vào học Flashcard ngay →
                  </button>
                  <button
                    type="button"
                    className="slp-task-popup__secondary-btn"
                    onClick={() => openMatchingExercise(currentTask)}
                  >
                    🧩 Chơi Nối câu
                  </button>
                  <button
                    type="button"
                    className="slp-task-popup__secondary-btn"
                    onClick={() => openFillBlankExercise(currentTask)}
                  >
                    ✏️ Điền ô trống
                  </button>
                  <button
                    type="button"
                    className="slp-task-popup__secondary-btn"
                    onClick={() => openBingoExercise(currentTask)}
                  >
                    🎯 Chơi Bingo
                  </button>
                </>
              ) : currentTask.type === 'practice' ? (
                <>
                  <button
                    type="button"
                    className="slp-task-popup__primary-btn"
                    onClick={() => openFillBlankExercise(currentTask)}
                  >
                    ✏️ Vào làm Điền vào ô trống ngay →
                  </button>
                  <button
                    type="button"
                    className="slp-task-popup__secondary-btn"
                    onClick={() => openBingoExercise(currentTask)}
                  >
                    🎯 Chơi Bingo
                  </button>
                  <button
                    type="button"
                    className="slp-task-popup__secondary-btn"
                    onClick={() => openMatchingExercise(currentTask)}
                  >
                    🧩 Chơi Nối câu
                  </button>
                  <button
                    type="button"
                    className="slp-task-popup__secondary-btn"
                    onClick={() => openFlashcardLesson(currentTask)}
                  >
                    📘 Ôn Flashcard
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="slp-task-popup__primary-btn"
                    onClick={() => openBingoExercise(currentTask)}
                  >
                    🎯 Vào chơi Bingo ngay →
                  </button>
                  <button
                    type="button"
                    className="slp-task-popup__secondary-btn"
                    onClick={() => openMatchingExercise(currentTask)}
                  >
                    🧩 Chơi Nối câu
                  </button>
                  <button
                    type="button"
                    className="slp-task-popup__secondary-btn"
                    onClick={() => openFillBlankExercise(currentTask)}
                  >
                    ✏️ Điền vào ô trống
                  </button>
                  <button
                    type="button"
                    className="slp-task-popup__secondary-btn"
                    onClick={() => {
                      closeTaskPopup()
                      onNavigateAssignments()
                    }}
                  >
                    📝 Mở trang Bài tập
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const LIVE_GAME_LABEL: Record<StudentGameKey, string> = {
  flashcard: '📘 Học Flashcard',
  'fill-blank': '✏️ Điền ô trống',
  matching: '🧩 Nối câu',
  quiz: '🎯 Quiz trắc nghiệm',
  bingo: '🎲 Bingo',
}

const LIVE_GAME_TITLE: Record<StudentGameKey, string> = {
  flashcard: 'Học Flashcard',
  'fill-blank': 'Điền ô trống',
  matching: 'Nối câu',
  quiz: 'Quiz trắc nghiệm',
  bingo: 'Bingo',
}

/** Live mode: the game the task is played with (tests have none: they open in the exam player). */
function liveTaskTitle(flow: StudentLearningPathFlow, task: StudentStageTask) {
  const game = flow.live?.gamesFor(task.id)[0]
  return game ? LIVE_GAME_TITLE[game] : 'Bài kiểm tra'
}

function liveTaskLabel(flow: StudentLearningPathFlow, task: StudentStageTask) {
  const game = flow.live?.gamesFor(task.id)[0]
  return game ? LIVE_GAME_LABEL[game] : '📝 Bài kiểm tra'
}

/** Live mode: the one game of the task (tests: exam player). */
function LiveTaskButtons({ flow, task }: { flow: StudentLearningPathFlow; task: StudentStageTask }) {
  const game = flow.live?.gamesFor(task.id)[0]
  if (!game)
    return (
      <button type="button" className="slp-task-popup__primary-btn" onClick={() => flow.openFlashcardLesson(task)}>
        {task.completed ? 'Làm lại bài kiểm tra (luyện tập) →' : 'Bắt đầu làm bài →'}
      </button>
    )
  const open = () => {
    if (game === 'flashcard') flow.openFlashcardLesson(task)
    else if (game === 'matching') flow.openMatchingExercise(task)
    else if (game === 'quiz') flow.openQuizExercise(task)
    else if (game === 'bingo') flow.openBingoExercise(task)
    else flow.openFillBlankExercise(task)
  }
  return (
    <button type="button" className="slp-task-popup__primary-btn" onClick={open}>
      {LIVE_GAME_LABEL[game]} →
    </button>
  )
}
