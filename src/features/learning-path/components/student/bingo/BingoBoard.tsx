import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import type { StudentBingoGame } from '../../../hooks/useStudentBingo'

interface BingoBoardProps {
  game: StudentBingoGame
}

function cellLabel(number: number, state: string): string {
  return `Ô ${number}: ${state}`
}

export function BingoBoard({ game }: BingoBoardProps) {
  const { exercise, answers, activeCell, starCells, openCell } = game
  const cells = Array.from({ length: exercise.boardSize * exercise.boardSize }, (_, i) => i)

  return (
    <section className="slp-bingo-board" aria-label="Bảng Bingo">
      <div className="slp-bingo-board__sign">
        <img src={GAMIFICATION_ASSETS.fillWoodBanner} alt="" className="slp-bingo-board__sign-bg" />
        <img src={GAMIFICATION_ASSETS.bingoTitle} alt="BINGO" className="slp-bingo-board__title" />
      </div>
      <p className="slp-bingo-board__caption">
        Chọn đáp án đúng để mở ô. Đủ 1 hàng ngang, dọc hoặc chéo là Bingo!
      </p>

      <div
        className="slp-bingo-grid"
        style={{ gridTemplateColumns: `repeat(${exercise.boardSize}, 1fr)` }}
      >
        {cells.map((cell) => {
          const number = cell + 1
          const isFree = cell === exercise.freeCellIndex || (exercise.extraFreeCells ?? []).includes(cell)
          const isStar = starCells.has(cell)
          const answer = answers[cell]
          const isActive = cell === activeCell
          const isFlipped = isFree || isStar || Boolean(answer) || isActive

          const backClass = isStar
            ? 'slp-bingo-tile__back--star'
            : isFree
              ? 'slp-bingo-tile__back--free'
              : isActive
                ? 'slp-bingo-tile__back--active'
                : answer?.correct
                  ? 'slp-bingo-tile__back--correct'
                  : 'slp-bingo-tile__back--wrong'

          const state = isFree
            ? 'ô miễn phí'
            : !answer
              ? isActive ? 'đang mở' : 'chưa trả lời'
              : answer.correct ? 'trả lời đúng' : 'trả lời sai'

          return (
            <button
              key={cell}
              type="button"
              className={[
                'slp-bingo-tile',
                isFlipped ? 'slp-bingo-tile--flipped' : '',
                isStar ? 'slp-bingo-tile--star' : '',
                isActive ? 'slp-bingo-tile--active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => openCell(cell)}
              disabled={isFree}
              aria-pressed={isActive}
              aria-label={cellLabel(number, state)}
            >
              <span className="slp-bingo-tile__inner">
                <span className="slp-bingo-tile__face slp-bingo-tile__front" aria-hidden="true">
                  ?
                </span>
                <span
                  className={`slp-bingo-tile__face slp-bingo-tile__back ${backClass}`}
                  aria-hidden="true"
                >
                  {isStar ? (
                    <img src={GAMIFICATION_ASSETS.bingoStarTile} alt="" className="slp-bingo-tile__star-img" />
                  ) : isFree ? (
                    <>
                      <img src={GAMIFICATION_ASSETS.bingoStar} alt="" className="slp-bingo-tile__free-star" />
                      <span className="slp-bingo-tile__free-text">FREE</span>
                    </>
                  ) : (
                    <>
                      <span className="slp-bingo-tile__number">{number}</span>
                      {answer && (
                        <span
                          className={`slp-bingo-tile__badge ${
                            answer.correct ? 'slp-bingo-tile__badge--ok' : 'slp-bingo-tile__badge--bad'
                          }`}
                        >
                          {answer.correct ? (
                            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          ) : (
                            <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round">
                              <line x1="6" y1="6" x2="18" y2="18" />
                              <line x1="18" y1="6" x2="6" y2="18" />
                            </svg>
                          )}
                        </span>
                      )}
                    </>
                  )}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

