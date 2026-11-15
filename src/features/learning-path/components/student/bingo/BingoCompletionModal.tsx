import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import type { StudentBingoGame } from '../../../hooks/useStudentBingo'

interface BingoCompletionModalProps {
  game: StudentBingoGame
  onBackToStageDetail: () => void
}

export function BingoCompletionModal({ game, onBackToStageDetail }: BingoCompletionModalProps) {
  const {
    showCompletion,
    closeCompletion,
    answeredCount,
    correctCount,
    totalQuestions,
    bingoCount,
    xp,
    restart,
  } = game

  if (!showCompletion) return null

  const accuracy = Math.round((correctCount / totalQuestions) * 100)

  return (
    <div
      className="slp-bingo-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Hoàn thành nhiệm vụ Bingo"
    >
      <div className="slp-bingo-modal-backdrop" onClick={closeCompletion} />

      <div className="slp-bingo-completion">
        <div className="slp-bingo-completion__crown-wrap">
          <img
            src={GAMIFICATION_ASSETS.bingoCrown}
            alt=""
            className="slp-bingo-completion__crown"
          />
        </div>

        <h2 className="slp-bingo-completion__title">Hoàn thành nhiệm vụ Bingo!</h2>
        <p className="slp-bingo-completion__subtitle">
          Bạn đã trả lời đầy đủ <strong>{answeredCount}/{totalQuestions} câu hỏi</strong> và hoàn thành nhiệm vụ vận dụng kiến thức!
        </p>

        <div className="slp-bingo-completion__stats">
          <div className="slp-bingo-completion__stat-box">
            <span className="slp-bingo-completion__stat-label">Số câu đúng</span>
            <strong className="slp-bingo-completion__stat-value slp-bingo-completion__stat-value--green">
              {correctCount} / {totalQuestions}
            </strong>
            <small>Độ chính xác {accuracy}%</small>
          </div>

          <div className="slp-bingo-completion__stat-box">
            <span className="slp-bingo-completion__stat-label">Đường Bingo</span>
            <strong className="slp-bingo-completion__stat-value slp-bingo-completion__stat-value--amber">
              {bingoCount}
            </strong>
            <small>Hàng, cột & chéo</small>
          </div>

          <div className="slp-bingo-completion__stat-box">
            <span className="slp-bingo-completion__stat-label">Tổng điểm thưởng</span>
            <strong className="slp-bingo-completion__stat-value slp-bingo-completion__stat-value--gold">
              +{xp} XP
            </strong>
            <small>Ghi nhận vào lộ trình</small>
          </div>
        </div>

        <div className="slp-bingo-completion__actions">
          <button
            type="button"
            className="slp-bingo-completion__review-btn"
            onClick={closeCompletion}
          >
            Xem lại các ô
          </button>
          <button
            type="button"
            className="slp-bingo-completion__replay-btn"
            onClick={restart}
          >
            Làm lại từ đầu
          </button>
          <button
            type="button"
            className="slp-bingo-completion__primary-btn"
            onClick={onBackToStageDetail}
          >
            Về bản đồ lộ trình →
          </button>
        </div>
      </div>
    </div>
  )
}

