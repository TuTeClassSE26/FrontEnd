import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import type { StudentLearningPathFlow } from '../../hooks/useStudentLearningPath'
import { studentQuizExercise } from '../../data/studentQuizData'
import { StudentGameSwitcher } from './StudentGameSwitcher'
import { BingoRichText } from './bingo/BingoMath'
import { quizBanner, quizCheer, type QuizBanner } from '../../utils/quizCheer'
import { QuizFlame, QuizToast } from './StudentQuizBanner'
import { formatTimer } from '../../utils/studentFillBlank.utils'

interface StudentQuizViewProps {
  flow: StudentLearningPathFlow
}

const LETTERS = ['A', 'B', 'C', 'D']

export function StudentQuizView({ flow }: StudentQuizViewProps) {
  const { state, backToStageDetail, claimQuizRewards, awardCorrectAnswers } = flow
  const liveQuiz = flow.live?.quiz ?? null
  const exercise = liveQuiz ?? studentQuizExercise
  const total = exercise.questions.length
  /** Live mode: answer keys arrive one by one from `/check`, never with the questions. */
  const [revealed, setRevealed] = useState<Record<string, { correctIndex: number; explanation: string }>>({})
  const checking = useRef(false)
  const correctIndexOf = (item: { id: string; correctIndex: number }) => revealed[item.id]?.correctIndex ?? item.correctIndex
  const explanationOf = (item: { id: string; explanation: string }) => revealed[item.id]?.explanation ?? item.explanation

  const [current, setCurrent] = useState(0)
  /** questionId -> chosen option index. A question is locked once answered. */
  const [answers, setAnswers] = useState<Record<string, number>>({})
  /** Question ids in the order they were answered. */
  const [order, setOrder] = useState<string[]>([])
  const [marked, setMarked] = useState<Record<string, boolean>>({})
  const [remaining, setRemaining] = useState(exercise.initialSeconds)
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    const timer = window.setInterval(() => setRemaining((value) => (value > 0 ? value - 1 : 0)), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const question = exercise.questions[current]
  const chosen = answers[question.id]
  const answered = chosen !== undefined

  // Streaks follow the order the student answered in, not the order of the question numbers.
  const stats = useMemo(() => {
    const results = order.map((id) => {
      const item = exercise.questions.find((entry) => entry.id === id)
      return !!item && answers[id] === correctIndexOf(item)
    })
    let best = 0
    let run = 0
    results.forEach((ok) => {
      run = ok ? run + 1 : 0
      best = Math.max(best, run)
    })
    let streak = 0
    for (let index = results.length - 1; index >= 0 && results[index]; index -= 1) streak += 1
    let wrongRun = 0
    for (let index = results.length - 1; index >= 0 && !results[index]; index -= 1) wrongRun += 1
    return { correct: results.filter(Boolean).length, streak, wrongRun, best, count: order.length }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, answers, exercise.questions, revealed])

  const progressPercent = Math.round((stats.count / total) * 100)

  // Reaching a streak milestone grants its reward for real (XP / badge), once per student.
  const reachedSteps = exercise.rewardSteps.filter((step) => stats.best >= step.streak)
  const unclaimed = reachedSteps.filter((step) => !state.claimedQuizRewardIds.includes(step.id))
  const [banner, setBanner] = useState<{ data: QuizBanner; token: number } | null>(null)
  const closeBanner = useCallback(() => setBanner(null), [])
  const gridRef = useRef<HTMLDivElement>(null)
  // The list scrolls by itself, so keep the current question in view however many questions there are.
  useEffect(() => {
    gridRef.current?.querySelector<HTMLElement>('.is-current')?.scrollIntoView({ block: 'nearest' })
  }, [current])
  useEffect(() => {
    if (unclaimed.length === 0) return
    claimQuizRewards(unclaimed)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats.best])

  async function choose(index: number) {
    if (answered || checking.current) return
    let correctIndex = question.correctIndex
    if (liveQuiz && flow.live) {
      checking.current = true
      try {
        const key = await flow.live.checkQuizAnswer(liveQuiz.activityId, question.id, index)
        setRevealed((prev) => ({ ...prev, [question.id]: key }))
        correctIndex = key.correctIndex
      } catch {
        return
      } finally {
        checking.current = false
      }
    }
    setAnswers((prev) => ({ ...prev, [question.id]: index }))
    setOrder((prev) => [...prev, question.id])
    const right = index === correctIndex
    if (right) awardCorrectAnswers([`quiz:${question.id}`])
    // Praise / cheering for the run this answer makes: a toast, or the flame on every 5th correct answer in a row.
    const run = right ? stats.streak + 1 : 0
    // The flame carries the streak reward (once per student); the toasts only mention the +10 XP of the answer.
    const step = exercise.rewardSteps.find((item) => item.streak === run && !state.claimedQuizRewardIds.includes(item.id))
    const next = quizBanner(run, right ? 0 : stats.wrongRun + 1, step?.label)
    setBanner(next ? { data: next, token: Date.now() } : null)
  }

  /** Live mode records the attempt; the result modal of the page shows the score. */
  function finish() {
    setFinished(true)
    if (!liveQuiz || !flow.live) return
    void flow.live.submit(liveQuiz.activityId, {
      answers: exercise.questions.map((item) => {
        const pick = answers[item.id]
        const optionId = pick === undefined ? undefined : liveQuiz.optionIds[item.id]?.[pick]
        return { questionId: item.id, selectedOptionIds: optionId ? [optionId] : [] }
      }),
    })
  }

  function go(offset: number) {
    setCurrent((value) => Math.min(total - 1, Math.max(0, value + offset)))
  }

  function reset() {
    setAnswers({})
    setOrder([])
    setMarked({})
    setCurrent(0)
    setFinished(false)
    setBanner(null)
  }

  const cheer = quizCheer(stats.streak, stats.wrongRun)
  const nextLabel = current === total - 1 ? 'Hoàn thành' : 'Câu tiếp theo'

  return (
    <div className="slp-fb-stage" role="dialog" aria-label="Nhiệm vụ Quiz trắc nghiệm">
      <img src={GAMIFICATION_ASSETS.flashcardBalconyBg} alt="" className="slp-fb-stage__bg" />

      <header className="slp-fb-topbar">
        <div className="slp-fb-topbar__left">
          <button
            type="button"
            className="slp-fb-back-btn"
            onClick={backToStageDetail}
            aria-label="Quay lại bản đồ tuần học"
            title="Quay lại bản đồ tuần học"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
          <StudentGameSwitcher
            flow={flow}
            current="quiz"
          />
        </div>

        <div className="slp-fb-progress">
          <div className="slp-fb-progress__col">
            <span className="slp-fb-progress__label">Tiến độ làm bài</span>
            <div className="slp-fb-progress__bar" aria-hidden="true">
              <div className="slp-fb-progress__fill" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
          <strong className="slp-fb-progress__count">
            {stats.count} / {total} câu
          </strong>
        </div>

        <div className="slp-fb-topbar__right">
          <div className="slp-fb-stats-pill">
            <div className="slp-fb-stat">
              <img src={GAMIFICATION_ASSETS.streakFire} alt="" className="slp-fb-stat__img" aria-hidden="true" />
              <div className="slp-fb-stat__meta">
                <strong>{stats.streak}</strong>
                <span>Chuỗi đúng</span>
              </div>
            </div>
            <div className="slp-fb-stat">
              <span className="slp-fb-stat__star" aria-hidden="true">
                <img src="/assets/gamification/xp-star-radial.png" alt="" width="24" height="24" />
              </span>
              <div className="slp-fb-stat__meta">
                <strong>{state.xp}</strong>
                <span>Điểm XP</span>
              </div>
            </div>
            <div className="slp-fb-stat">
              <img src={GAMIFICATION_ASSETS.achievementMedal} alt="" className="slp-fb-stat__img" aria-hidden="true" />
              <div className="slp-fb-stat__meta">
                <strong>{state.streakDays}</strong>
                <span>Chuỗi học</span>
              </div>
            </div>
          </div>
          <button type="button" className="slp-fb-exit-btn" onClick={backToStageDetail}>
            <span>Thoát</span>
          </button>
        </div>
      </header>

      <div className="slp-fb-banner-row">
        {banner?.data.kind === 'toast' ? (
          <QuizToast banner={banner.data} token={banner.token} onDone={closeBanner} />
        ) : (
          <div className="slp-fb-wood-banner">
            <img src={GAMIFICATION_ASSETS.fillWoodBanner} alt="" className="slp-fb-wood-banner__bg" aria-hidden="true" />
            <div className="slp-fb-wood-banner__content">
              <h1 title={exercise.title}>{exercise.title}</h1>
              <p>Chọn đáp án đúng, giữ chuỗi trả lời đúng để nhận thưởng.</p>
            </div>
          </div>
        )}
        <div className="slp-fb-timer-pill" aria-label={`Thời gian còn lại ${formatTimer(remaining)}`}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 1.5" />
            <path d="M9 2h6" />
            <path d="M12 2v3" />
          </svg>
          <strong>{formatTimer(remaining)}</strong>
        </div>
      </div>

      <div className="slp-fb-board-wrap">
        {finished ? (
          <div className="slp-fb-board slp-qz-result" role="status">
            <img src="/assets/gamification/trophy-record.png" alt="" width="84" height="84" aria-hidden="true" />
            <h2>{stats.correct === total ? 'Xuất sắc! Đúng tất cả!' : 'Hoàn thành Quiz!'}</h2>
            <p className="slp-qz-result__lead">
              Bạn trả lời đúng <strong>{stats.correct}/{total}</strong> câu
            </p>
            <ul className="slp-qz-result__stats">
              <li className="is-ok">
                <b>{stats.correct}</b>
                <span>Câu đúng</span>
              </li>
              <li className="is-bad">
                <b>{stats.count - stats.correct}</b>
                <span>Câu sai</span>
              </li>
              <li className={total - stats.count > 0 ? 'is-skip' : ''}>
                <b>{total - stats.count}</b>
                <span>Chưa làm</span>
              </li>
              <li className="is-streak">
                <b>{stats.best}</b>
                <span>Chuỗi đúng dài nhất</span>
              </li>
            </ul>
            <div className="slp-qz-result__actions">
              <button type="button" className="slp-qz-btn slp-qz-btn--ghost" onClick={reset}>
                ↻ Làm lại
              </button>
              <button
                type="button"
                className="slp-qz-btn slp-qz-btn--ghost"
                onClick={() => {
                  setFinished(false)
                  // Straight to the first question that is still open, otherwise to the start.
                  const open = exercise.questions.findIndex((item) => answers[item.id] === undefined)
                  setCurrent(Math.max(0, open))
                }}
              >
                {total - stats.count > 0 ? 'Làm tiếp câu chưa làm' : 'Xem lại bài làm'}
              </button>
              <button type="button" className="slp-qz-btn slp-qz-btn--primary" onClick={backToStageDetail}>
                Về bản đồ tuần →
              </button>
            </div>
          </div>
        ) : (
          <div className="slp-fb-board slp-qz-board">
            <section key={question.id} className="slp-qz-question" aria-label={`Câu hỏi ${current + 1}`}>
              <div className="slp-qz-question__meta">
                <span className="slp-qz-chip">Câu {current + 1} / {total}</span>
                <span className="slp-qz-chip slp-qz-chip--level">Mức độ: {question.level}</span>
                <button
                  type="button"
                  className={`slp-qz-flag ${marked[question.id] ? 'is-on' : ''}`}
                  aria-pressed={!!marked[question.id]}
                  onClick={() => setMarked((prev) => ({ ...prev, [question.id]: !prev[question.id] }))}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill={marked[question.id] ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 21V4h11l-1.5 4L16 12H5" />
                  </svg>
                  {marked[question.id] ? 'Đã đánh dấu' : 'Đánh dấu'}
                </button>
              </div>
              <p className="slp-qz-question__prompt" tabIndex={0} style={{ whiteSpace: 'pre-line' }}><BingoRichText text={question.prompt} /></p>
              <div className="slp-qz-options" role="radiogroup" aria-label="Các đáp án">
                {question.options.map((option, index) => {
                  const isCorrect = answered && index === correctIndexOf(question)
                  const isWrong = answered && index === chosen && index !== correctIndexOf(question)
                  return (
                    <button
                      key={`${question.id}:${index}`}
                      type="button"
                      role="radio"
                      aria-checked={chosen === index}
                      disabled={answered}
                      className={`slp-qz-option ${isCorrect ? 'is-correct' : ''} ${isWrong ? 'is-wrong' : ''}`}
                      onClick={() => void choose(index)}
                    >
                      <span className="slp-qz-option__letter">{LETTERS[index]}</span>
                      <BingoRichText text={option} className="slp-qz-option__text" />
                    </button>
                  )
                })}
              </div>
              {/* Slot reserved at the bottom of the card: the explanation only appears once an answer is chosen. */}
              <div className="slp-qz-explain-slot">
                {answered && (
                  <div
                    className={`slp-qz-explain ${chosen === correctIndexOf(question) ? 'is-correct' : 'is-wrong'}`}
                    role="status"
                  >
                    <span className="slp-qz-explain__icon" aria-hidden="true">
                      {chosen === correctIndexOf(question) ? '✓' : '!'}
                    </span>
                    <div className="slp-qz-explain__text">
                      <strong>{chosen === correctIndexOf(question) ? 'Chính xác!' : 'Chưa đúng'}</strong>
                      <p><BingoRichText text={explanationOf(question)} /></p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <aside className="slp-qz-side">
              <div className="slp-qz-record">
                <img src="/assets/gamification/trophy-record.png" alt="" width="28" height="28" aria-hidden="true" />
                <span>Kỷ lục chuỗi đúng</span>
                <strong>{stats.best} câu</strong>
              </div>

              <h3>
                Danh sách câu hỏi
                {Object.values(marked).some(Boolean) && (
                  <span className="slp-qz-marked-count">{Object.values(marked).filter(Boolean).length} đã đánh dấu</span>
                )}
              </h3>
              <div className="slp-qz-grid" ref={gridRef}>
                {exercise.questions.map((item, index) => {
                  const pick = answers[item.id]
                  const status = pick === undefined ? '' : pick === correctIndexOf(item) ? 'is-correct' : 'is-wrong'
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`${status} ${index === current ? 'is-current' : ''} ${marked[item.id] ? 'is-marked' : ''}`}
                      onClick={() => setCurrent(index)}
                      aria-label={`Câu ${index + 1}`}
                    >
                      {index + 1}
                    </button>
                  )
                })}
              </div>

              <h3>Phần thưởng chuỗi đúng</h3>
              <ul className="slp-qz-rewards">
                {exercise.rewardSteps.map((step, stepIndex) => {
                  const reached = state.claimedQuizRewardIds.includes(step.id)
                  return (
                    <li key={step.id} className={reached ? 'is-reached' : ''}>
                      <img
                        src={`/assets/gamification/gift-milestone-${stepIndex + 1}.png`}
                        alt=""
                        aria-hidden="true"
                      />
                      <b>{step.streak} câu</b>
                      <small>{step.label}</small>
                    </li>
                  )
                })}
              </ul>
            </aside>
          </div>
        )}
      </div>

      {/* Boy + speech bubble, same as the fill-blank and matching games. */}
      <div className="slp-fb-hero" aria-hidden="true">
        <div className="slp-fb-speech slp-qz-speech">
          {finished ? (
            <>
              <strong>
                Đúng {stats.correct}/{total} câu!
              </strong>
              <span>{stats.correct === total ? 'Xuất sắc! Tuyệt đối!' : 'Cố gắng hơn lần sau nhé!'}</span>
            </>
          ) : !answered ? (
            <>
              <span>Đọc kỹ đề bài rồi</span>
              <span>chọn đáp án đúng</span>
              <strong>để giữ chuỗi nhé!</strong>
            </>
          ) : (
            <>
              <strong>{cheer.title}</strong>
              <span>{cheer.note}</span>
            </>
          )}
        </div>
        <img src={GAMIFICATION_ASSETS.matchingBoyBook} alt="" className="slp-fb-hero__img" />
      </div>

      {banner?.data.kind === 'flame' && <QuizFlame banner={banner.data} token={banner.token} onDone={closeBanner} />}


      {/* Previous on the left and next on the right of the board, so the thumb or mouse always finds them in the same place. */}
      {!finished && (
        <footer className="slp-fb-footer slp-qz-footer">
          <button type="button" className="slp-qz-btn slp-qz-btn--ghost" onClick={() => go(-1)} disabled={current === 0}>
            <span aria-hidden="true">←</span> Câu trước
          </button>
          <span className="slp-qz-footer__count" aria-live="polite">
            Đã làm {stats.count}/{total} câu
          </span>
          <button
            type="button"
            className={`slp-qz-btn slp-qz-btn--primary ${current === total - 1 ? 'is-finish' : ''} ${answered ? 'is-ready' : ''}`}
            onClick={() => (current === total - 1 ? finish() : go(1))}
          >
            {nextLabel} <span aria-hidden="true">{current === total - 1 ? '✓' : '→'}</span>
          </button>
        </footer>
      )}
    </div>
  )
}
