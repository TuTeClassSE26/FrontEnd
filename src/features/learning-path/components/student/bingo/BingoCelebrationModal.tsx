import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import type { StudentBingoGame } from '../../../hooks/useStudentBingo'
import { describeBingoLine } from '../../../utils/studentBingo.utils'

interface BingoCelebrationModalProps {
  game: StudentBingoGame
}

export function BingoCelebrationModal({ game }: BingoCelebrationModalProps) {
  const { celebration, closeCelebration } = game
  if (!celebration || celebration.lines.length === 0) return null

  const firstLine = celebration.lines[0]
  const lineDesc = describeBingoLine(firstLine.kind)
  const lineCount = celebration.lines.length
  const headline =
    lineCount > 1
      ? `Bạn đã hoàn thành ${lineCount} đường Bingo cùng lúc!`
      : `Bạn đã hoàn thành 1 ${lineDesc}!`

  return (
    <div
      className="slp-bingo-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Chúc mừng đạt Bingo"
    >
      <div className="slp-bingo-modal-backdrop" onClick={closeCelebration} />

      <div className="slp-bingo-celebration">
        {/* Floating Confetti & Sparkles */}
        <img
          src={GAMIFICATION_ASSETS.bingoConfettiA}
          alt=""
          className="slp-bingo-celebration__confetti-left"
          aria-hidden="true"
        />
        <img
          src={GAMIFICATION_ASSETS.bingoConfettiB}
          alt=""
          className="slp-bingo-celebration__confetti-right"
          aria-hidden="true"
        />
        <img
          src={GAMIFICATION_ASSETS.bingoSparkle}
          alt=""
          className="slp-bingo-celebration__sparkle slp-bingo-celebration__sparkle--top"
          aria-hidden="true"
        />
        <img
          src={GAMIFICATION_ASSETS.bingoSparkle}
          alt=""
          className="slp-bingo-celebration__sparkle slp-bingo-celebration__sparkle--bot"
          aria-hidden="true"
        />

        {/* Top 5 glowing star tiles representing the completed Bingo line */}
        <div className="slp-bingo-celebration__star-row" aria-label="Hàng ô Bingo vàng rực rỡ">
          {firstLine.cells.map((cellIdx) => (
            <div key={cellIdx} className="slp-bingo-celebration__star-tile">
              <img
                src={GAMIFICATION_ASSETS.bingoStarTile}
                alt=""
                className="slp-bingo-celebration__star-tile-img"
              />
            </div>
          ))}
        </div>

        {/* Sunburst background glow */}
        <img
          src={GAMIFICATION_ASSETS.bingoSunburst}
          alt=""
          className="slp-bingo-celebration__sunburst"
          aria-hidden="true"
        />

        {/* Golden Crown on top of BINGO title */}
        <img
          src={GAMIFICATION_ASSETS.bingoCrown}
          alt=""
          className="slp-bingo-celebration__crown"
          aria-hidden="true"
        />

        {/* BINGO! Title Banner */}
        <div className="slp-bingo-celebration__title-wrap">
          <img
            src={GAMIFICATION_ASSETS.bingoTitle}
            alt="BINGO!"
            className="slp-bingo-celebration__title-img"
          />
        </div>

        {/* Ribbon headline: "Bạn đã hoàn thành 1 hàng ngang!" */}
        <div className="slp-bingo-celebration__ribbon">
          <span>{headline}</span>
        </div>

        {/* Main Content: Cheering boy on left, Rewards card on right */}
        <div className="slp-bingo-celebration__body">
          <img
            src={GAMIFICATION_ASSETS.bingoBoyCheer}
            alt=""
            className="slp-bingo-celebration__boy"
            aria-hidden="true"
          />

          <div className="slp-bingo-celebration__card">
            {/* Rewards Pill */}
            <div className="slp-bingo-celebration__stats">
              <div className="slp-bingo-celebration__stat-item">
                <span className="slp-bingo-celebration__stat-icon">⭐</span>
                <strong>+50</strong>
                <small>Điểm XP</small>
              </div>

              <div className="slp-bingo-celebration__stat-divider" aria-hidden="true" />

              <div className="slp-bingo-celebration__stat-item">
                <span className="slp-bingo-celebration__stat-icon">🏅</span>
                <strong>+{lineCount}</strong>
                <small>Số lần Bingo</small>
              </div>

              <div className="slp-bingo-celebration__stat-divider" aria-hidden="true" />

              <div className="slp-bingo-celebration__stat-item">
                <span className="slp-bingo-celebration__stat-icon">🔥</span>
                <strong>+{game.correctStreak > 0 ? 1 : 0}</strong>
                <small>Chuỗi đúng</small>
              </div>
            </div>

            {/* Blue Action Button: "Tuyệt vời!" */}
            <button
              type="button"
              className="slp-bingo-celebration__cta-btn"
              onClick={closeCelebration}
              autoFocus
            >
              <span>Tuyệt vời!</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

