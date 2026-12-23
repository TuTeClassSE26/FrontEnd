import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import type { StudentBingoGame } from '../../../hooks/useStudentBingo'
import { formatBingoClock } from '../../../utils/studentBingo.utils'
import { BingoMath, BingoRichText } from './BingoMath'

interface BingoQuestionPanelProps {
  game: StudentBingoGame
}

export function BingoQuestionPanel({ game }: BingoQuestionPanelProps) {
  const {
    activeQuestion,
    activeAnswer,
    questionNumber,
    totalQuestions,
    questionSeconds,
    answerActive,
  } = game

  return (
    <div className="slp-bingo-q-wrap">
      {/* Keyed by cell so every newly opened question flips into view */}
      <article key={activeQuestion.cellIndex} className="slp-bingo-q" aria-live="polite">
        <header className="slp-bingo-q__head">
          <span className="slp-bingo-q__badge">
            Câu {questionNumber} / {totalQuestions}
          </span>
          <span className="slp-bingo-q__timer">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <polyline points="12 7 12 12 15 14" />
            </svg>
            {formatBingoClock(questionSeconds)}
          </span>
        </header>

        <h2 className="slp-bingo-q__prompt">
          <BingoRichText text={activeQuestion.prompt} />
        </h2>
        <p className="slp-bingo-q__instruction">{activeQuestion.instruction}</p>

        <div className="slp-bingo-q__options">
          {activeQuestion.options.map((option) => {
            const isSelected = activeAnswer?.selectedKey === option.key
            const isCorrectKey = option.key === activeQuestion.correctKey
            const state = !activeAnswer
              ? ''
              : isCorrectKey
                ? 'slp-bingo-opt--correct'
                : isSelected
                  ? 'slp-bingo-opt--wrong'
                  : 'slp-bingo-opt--dim'

            return (
              <button
                key={option.key}
                type="button"
                className={`slp-bingo-opt ${state}`.trim()}
                onClick={() => answerActive(option.key)}
                disabled={Boolean(activeAnswer) || game.checking}
                aria-label={`Đáp án ${option.key}`}
              >
                <span className="slp-bingo-opt__key">{option.key}</span>
                {option.text !== undefined ? (
                  <BingoRichText text={option.text} className="slp-bingo-opt__math" />
                ) : (
                  <BingoMath latex={option.latex} className="slp-bingo-opt__math" />
                )}
                {activeAnswer && (isCorrectKey || isSelected) && (
                  <span
                    className={`slp-bingo-opt__mark ${
                      isCorrectKey ? 'slp-bingo-opt__mark--ok' : 'slp-bingo-opt__mark--bad'
                    }`}
                    aria-hidden="true"
                  >
                    {isCorrectKey ? (
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round">
                        <line x1="6" y1="6" x2="18" y2="18" />
                        <line x1="18" y1="6" x2="6" y2="18" />
                      </svg>
                    )}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {activeAnswer ? (
          <section className="slp-bingo-solution">
            <h3 className="slp-bingo-solution__title">
              <img src={GAMIFICATION_ASSETS.fillBulbIcon} alt="" aria-hidden="true" />
              Lời giải
              <span
                className={`slp-bingo-solution__verdict ${
                  activeAnswer.correct ? 'is-correct' : 'is-wrong'
                }`}
              >
                {activeAnswer.correct ? 'Chính xác!' : 'Chưa đúng – xem lại lời giải nhé'}
              </span>
            </h3>
            <p className="slp-bingo-solution__intro">{activeQuestion.solutionIntro}</p>
            {activeQuestion.solutionLatex && (
              <BingoMath
                latex={`\\begin{aligned}${activeQuestion.solutionLatex}\\end{aligned}`}
                display
                className="slp-bingo-solution__math"
              />
            )}
          </section>
        ) : (
          <p className="slp-bingo-q__hint">
            Chọn một đáp án để mở ô. Mỗi ô chỉ được trả lời một lần.
          </p>
        )}
      </article>
    </div>
  )
}

