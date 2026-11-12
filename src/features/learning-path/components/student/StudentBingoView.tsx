import { useState } from 'react'
import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import { studentBingoExercise } from '../../data/studentBingoData'
import { useStudentBingo } from '../../hooks/useStudentBingo'
import type { StudentLearningPathFlow } from '../../hooks/useStudentLearningPath'
import { formatBingoClock } from '../../utils/studentBingo.utils'
import { BingoBoard } from './bingo/BingoBoard'
import { BingoCelebrationModal } from './bingo/BingoCelebrationModal'
import { BingoCompletionModal } from './bingo/BingoCompletionModal'
import { BingoQuestionPanel } from './bingo/BingoQuestionPanel'

interface StudentBingoViewProps {
  flow: StudentLearningPathFlow
}

export function StudentBingoView({ flow }: StudentBingoViewProps) {
  const {
    state,
    backToStageDetail,
    openFlashcardLesson,
    openMatchingExercise,
    openFillBlankExercise,
  } = flow

  const [showTopicMenu, setShowTopicMenu] = useState<boolean>(false)
  const game = useStudentBingo(studentBingoExercise)

  const progressPercent = Math.round((game.answeredCount / game.totalQuestions) * 100)

  return (
    <div className="slp-bingo-stage" role="dialog" aria-label="Nhiệm vụ Vận dụng Bingo">
      {/* Scenic Balcony Lake Background matching Reference Image 2 */}
      <img
        src={GAMIFICATION_ASSETS.bingoBalconyBg}
        alt=""
        className="slp-bingo-stage__bg"
      />

      {/* 1. TOP HEADER BAR */}
      <header className="slp-bingo-topbar">
        {/* Top-Left: Back Circle + Topic Pill */}
        <div className="slp-bingo-topbar__left">
          <button
            type="button"
            className="slp-bingo-back-btn"
            onClick={backToStageDetail}
            aria-label="Quay lại bản đồ tuần học"
            title="Quay lại bản đồ tuần học"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>

          <div className="slp-bingo-topic-dropdown-wrap">
            <button
              type="button"
              className="slp-bingo-topic-pill"
              onClick={() => setShowTopicMenu((prev) => !prev)}
              title="Chuyển đổi nhanh giữa các nhiệm vụ"
            >
              <span className="slp-bingo-topic-pill__icon" aria-hidden="true">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
              </span>
              <span className="slp-bingo-topic-pill__text">
                <small>{game.exercise.subjectLabel}</small>
                <strong>{game.exercise.topicTitle}</strong>
              </span>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#1d4ed8"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {showTopicMenu && (
              <div className="slp-bingo-topic-menu">
                <button
                  type="button"
                  className="slp-bingo-topic-menu__item"
                  onClick={() => {
                    setShowTopicMenu(false)
                    openFlashcardLesson()
                  }}
                >
                  📘 1. Học lý thuyết (Flashcard)
                </button>
                <button
                  type="button"
                  className="slp-bingo-topic-menu__item"
                  onClick={() => {
                    setShowTopicMenu(false)
                    openMatchingExercise()
                  }}
                >
                  🧩 2. Nối câu (Công thức & Mô tả)
                </button>
                <button
                  type="button"
                  className="slp-bingo-topic-menu__item"
                  onClick={() => {
                    setShowTopicMenu(false)
                    openFillBlankExercise()
                  }}
                >
                  ✏️ 3. Điền vào ô trống (Hằng đẳng thức)
                </button>
                <button
                  type="button"
                  className="slp-bingo-topic-menu__item slp-bingo-topic-menu__item--active"
                  onClick={() => setShowTopicMenu(false)}
                >
                  🎯 4. Vận dụng: Trò chơi Bingo
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Top-Center: Bingo Progress Pill ("Tiến độ để Bingo 12 / 30 câu") */}
        <div className="slp-bingo-progress">
          <div className="slp-bingo-progress__col">
            <span className="slp-bingo-progress__label">Tiến độ để Bingo</span>
            <div className="slp-bingo-progress__bar" aria-hidden="true">
              <div
                className="slp-bingo-progress__fill"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
          <strong className="slp-bingo-progress__count">
            {game.answeredCount} / {game.totalQuestions} câu
          </strong>
        </div>

        {/* Top-Right: Stats Pill + Total Timer */}
        <div className="slp-bingo-topbar__right">
          <div className="slp-bingo-stats-pill">
            <div className="slp-bingo-stat">
              <img
                src={GAMIFICATION_ASSETS.streakFire}
                alt=""
                className="slp-bingo-stat__img"
                aria-hidden="true"
              />
              <div className="slp-bingo-stat__meta">
                <strong>{game.correctStreak || state.streakDays}</strong>
                <span>Chuỗi đúng</span>
              </div>
            </div>

            <div className="slp-bingo-stat">
              <span className="slp-bingo-stat__star" aria-hidden="true">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="#fbbf24"
                  stroke="#d97706"
                  strokeWidth="1.4"
                >
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </span>
              <div className="slp-bingo-stat__meta">
                <strong>{game.xp}</strong>
                <span>Điểm XP</span>
              </div>
            </div>

            <div className="slp-bingo-stat">
              <img
                src={GAMIFICATION_ASSETS.achievementMedal}
                alt=""
                className="slp-bingo-stat__img"
                aria-hidden="true"
              />
              <div className="slp-bingo-stat__meta">
                <strong>{game.bingoCount}</strong>
                <span>Số lần Bingo</span>
              </div>
            </div>
          </div>

          <div className="slp-bingo-clock" title="Thời gian chơi">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#0284c7"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <polyline points="12 7 12 12 15 14" />
            </svg>
            <strong>{formatBingoClock(game.totalSeconds)}</strong>
          </div>
        </div>
      </header>

      {/* 2. MAIN ARENA: CENTERED BINGO BOARD (LEFT) + QUESTION CARD & ACTIONS (RIGHT) */}
      <main className="slp-bingo-main">
        {/* Left: 5x5 Bingo Board */}
        <BingoBoard game={game} />

        {/* Right: Question Panel + Action Buttons (matching Image 1) */}
        <div className="slp-bingo-right-col">
          <BingoQuestionPanel game={game} />

          <div className="slp-bingo-action-bar">
            <button
              type="button"
              className="slp-bingo-prev-btn"
              onClick={game.goPrevious}
              disabled={game.isFirstCell}
            >
              <span aria-hidden="true">←</span>
              <span>Câu trước</span>
            </button>

            <button
              type="button"
              className="slp-bingo-next-btn"
              onClick={game.goNext}
            >
              <span>{game.allAnswered ? 'Hoàn thành nhiệm vụ ✓' : 'Câu tiếp theo'}</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </main>

      {/* 3. BINGO CELEBRATION MODAL (Image 3) */}
      <BingoCelebrationModal game={game} />

      {/* 4. ALL QUESTIONS COMPLETED SUMMARY MODAL */}
      <BingoCompletionModal
        game={game}
        onBackToStageDetail={backToStageDetail}
      />
    </div>
  )
}

