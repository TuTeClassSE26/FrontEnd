import { GamificationIcon } from '@/shared/components/gamification'
import type { StudentLearningPathModalType } from '../../hooks/useStudentLearningPath'
import type {
  StudentLearningPathState,
  StudentLearningStage,
} from '../../types/studentLearningPath.types'

interface StudentLearningPathModalsProps {
  activeModal: StudentLearningPathModalType
  state: StudentLearningPathState
  selectedStage: StudentLearningStage
  onClose: () => void
  onToggleTaskComplete: (stageId: number, taskId: string) => void
  onNavigateAssignments: () => void
  onResetDemo: () => void
}

export function StudentLearningPathModals({
  activeModal,
  state,
  selectedStage,
  onClose,
  onToggleTaskComplete,
  onNavigateAssignments,
  onResetDemo,
}: StudentLearningPathModalsProps) {
  if (!activeModal) return null

  return (
    <div
      className="slp-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      {activeModal === 'tasks' && (
        <div className="slp-modal" role="dialog" aria-modal="true" aria-labelledby="slp-tasks-modal-title">
          <div className="slp-modal__head">
            <div>
              <span className="slp-modal__badge">
                Chặng {selectedStage.id} · {selectedStage.weekLabel}
              </span>
              <h3 id="slp-tasks-modal-title">{selectedStage.title}</h3>
            </div>
            <button type="button" className="slp-modal__close" onClick={onClose} aria-label="Đóng">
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
                <div className="slp-modal-task-actions">
                  <button
                    type="button"
                    className={`slp-modal-task-btn ${
                      task.completed ? 'slp-modal-task-btn--done' : 'slp-modal-task-btn--start'
                    }`}
                    onClick={() => onToggleTaskComplete(selectedStage.id, task.id)}
                  >
                    {task.completed ? '✓ Đã xong' : 'Hoàn thành'}
                  </button>
                  {!task.completed && (
                    <button
                      type="button"
                      className="slp-modal-task-btn slp-modal-task-btn--secondary"
                      onClick={onNavigateAssignments}
                    >
                      Làm bài →
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeModal === 'goal' && (
        <div className="slp-modal" role="dialog" aria-modal="true" aria-labelledby="slp-goal-modal-title">
          <div className="slp-modal__head">
            <div>
              <span className="slp-modal__badge">MỤC TIÊU HỌC TẬP CÁ NHÂN</span>
              <h3 id="slp-goal-modal-title">
                Đạt {state.targetScore} / {state.targetScoreMax} · {state.subjectName}
              </h3>
            </div>
            <button type="button" className="slp-modal__close" onClick={onClose} aria-label="Đóng">
              ×
            </button>
          </div>
          <p className="slp-modal-goal-desc">
            Lộ trình được cá nhân hóa trong <strong>8 tuần ({state.remainingDateRange})</strong> nhằm nâng mức điểm trung bình từ <strong>6,5 lên 8,0</strong> thông qua 8 giai đoạn chuyên đề.
          </p>
          <div className="slp-modal-goal-grid">
            <div className="slp-modal-goal-box slp-modal-goal-box--rose">
              <strong>Trọng tâm cần khắc phục</strong>
              {state.weaknesses.map((w) => (
                <p key={w}>• {w}</p>
              ))}
            </div>
            <div className="slp-modal-goal-box slp-modal-goal-box--green">
              <strong>Lợi thế hiện có</strong>
              {state.strengths.map((s) => (
                <p key={s}>• {s}</p>
              ))}
            </div>
          </div>
          <div className="slp-modal-footer slp-modal-footer--end">
            <button type="button" className="slp-modal-task-btn slp-modal-task-btn--start" onClick={onClose}>
              Đã hiểu
            </button>
          </div>
        </div>
      )}

      {activeModal === 'rewards' && (
        <div className="slp-modal" role="dialog" aria-modal="true" aria-labelledby="slp-rewards-modal-title">
          <div className="slp-modal__head">
            <div>
              <span className="slp-modal__badge">THÀNH TÍCH & PHẦN THƯỞNG NHẬN ĐƯỢC</span>
              <h3 id="slp-rewards-modal-title">Kho Thành tích & Rương báu Lộ trình</h3>
            </div>
            <button type="button" className="slp-modal__close" onClick={onClose} aria-label="Đóng">
              ×
            </button>
          </div>

          <div className="slp-reward-showcase">
            <div className="slp-reward-showcase__card">
              <GamificationIcon type="streak" size="lg" glow interactive />
              <strong>{state.streakDays} Ngày liên tiếp</strong>
              <span>{state.streakGoalHint}</span>
            </div>
            <div className="slp-reward-showcase__card">
              <GamificationIcon type="medal" size="lg" glow interactive />
              <strong>
                {state.completedStagesCount}/{state.totalStagesCount} Giai đoạn
              </strong>
              <span>Huân chương hoàn thành</span>
            </div>
            <div className="slp-reward-showcase__card">
              <GamificationIcon type="chest" size="lg" glow interactive />
              <strong>{state.rewardsReceivedCount} Phần thưởng</strong>
              <span>Đã mở khóa & nhận thưởng</span>
            </div>
          </div>

          <h4 className="slp-modal-section-title">Huy hiệu Thành tích cá nhân</h4>
          <div className="slp-medals-grid slp-medals-grid--spaced">
            {state.achievements.map((ach) => {
              const isLocked = ach.status === 'locked'
              const isCompleted = ach.status === 'completed'
              return (
                <div key={ach.id} className="slp-medal-row">
                  <GamificationIcon
                    type={ach.badgeType}
                    size="md"
                    glow={!isLocked}
                    grayscale={isLocked}
                    checked={isCompleted}
                  />
                  <div>
                    <strong>{ach.title}</strong>
                    <small>
                      {isCompleted
                        ? 'Đã hoàn thành ✓'
                        : ach.status === 'active'
                          ? 'Đang thực hiện'
                          : 'Chưa mở khóa 🔒'}
                    </small>
                  </div>
                </div>
              )
            })}
          </div>

          <h4 className="slp-modal-section-title">Danh sách Huân chương theo 8 Chặng</h4>
          <div className="slp-medals-grid">
            {state.stages.map((stage) => {
              const achieved = stage.completedCount >= stage.totalCount
              return (
                <div key={stage.id} className="slp-medal-row">
                  <GamificationIcon
                    type="medal"
                    size="md"
                    glow={achieved}
                    grayscale={!achieved}
                    checked={achieved}
                  />
                  <div>
                    <strong>{stage.rewardMedalTitle}</strong>
                    <small>
                      Chặng {stage.id} ({stage.weekLabel}) ·{' '}
                      {achieved ? 'Đã nhận thưởng ✓' : `${stage.completedCount}/${stage.totalCount} nhiệm vụ`}
                    </small>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="slp-modal-footer">
            <button
              type="button"
              className="slp-modal-task-btn slp-modal-task-btn--secondary"
              onClick={onResetDemo}
            >
              Đặt lại dữ liệu mẫu
            </button>
            <button type="button" className="slp-modal-task-btn slp-modal-task-btn--start" onClick={onClose}>
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

