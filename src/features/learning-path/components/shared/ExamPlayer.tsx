import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeftOutlined,
  BulbOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  CloseCircleFilled,
  FlagFilled,
  FlagOutlined,
  LeftOutlined,
  RightOutlined,
} from '@ant-design/icons'
import { Alert, App, Button, Progress, Tag } from 'antd'
import type { ActivityKind, LearningActivity, QuizQuestionView, SubmitActivityPayload, SubmitActivityResult } from '../../types/learningPathApi.types'
import {
  buildQuizSubmission,
  formatPercent,
  isTrueFalse,
  kindLabel,
  levelLabel,
  type QuizAnswers,
} from '../../utils/learningPathPresentation'
import { LearningPathRichText } from './LearningPathRichText'
import '../../pages/learning-path-exam.css'

const TEST_KINDS: ActivityKind[] = ['PRE_TEST', 'FINAL_TEST', 'CHECKPOINT']
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

export const isTestKind = (kind: ActivityKind) => TEST_KINDS.includes(kind)

/** True when the question has an answer (MCQ: one option; Đúng/Sai: every statement). Exported for tests. */
export function isAnswered(question: QuizQuestionView, answers: QuizAnswers): boolean {
  const answer = answers[question.id]
  if (!answer) return false
  if (isTrueFalse(question)) return question.options.every((o) => answer.statements?.[o.id] !== undefined)
  return (answer.selected?.length ?? 0) > 0
}

function formatClock(seconds: number) {
  const s = Math.max(0, seconds)
  const m = Math.floor(s / 60)
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

interface ExamPlayerProps {
  activity: LearningActivity
  /** Teacher preview: nothing is sent, the timer does not submit. */
  preview?: boolean
  submitting?: boolean
  onSubmit?: (payload: SubmitActivityPayload, answers: QuizAnswers) => void
  onExit: () => void
  /** Lesson / stage name shown above the title. */
  context?: string
}

/**
 * Full-page test player: timer and progress on top, one question at a time with large answer cards, a numbered grid
 * to jump between questions (answered / flagged / current), and a confirm step that lists unanswered questions.
 * Keys: ← → to move, A–D (or 1–4) to answer.
 */
export function ExamPlayer({ activity, preview = false, submitting = false, onSubmit, onExit, context }: ExamPlayerProps) {
  const { modal } = App.useApp()
  const questions = useMemo(() => activity.content.questions ?? [], [activity.content.questions])
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<QuizAnswers>({})
  const [flagged, setFlagged] = useState<Set<string>>(new Set())
  const [shownHints, setShownHints] = useState<Record<string, number>>({})
  const [secondsLeft, setSecondsLeft] = useState(Math.max(1, activity.estimatedMinutes) * 60)
  const autoSubmitted = useRef(false)
  const test = isTestKind(activity.kind)

  const question = questions[index]
  const answered = questions.filter((q) => isAnswered(q, answers)).length
  const allAnswered = answered === questions.length

  const send = useCallback(() => {
    if (preview || !onSubmit) return
    onSubmit(buildQuizSubmission(questions, answers), answers)
  }, [preview, onSubmit, questions, answers])

  useEffect(() => {
    const timer = window.setInterval(() => setSecondsLeft((s) => s - 1), 1000)
    return () => window.clearInterval(timer)
  }, [])

  // A test is handed in when time runs out; practice only shows the clock.
  useEffect(() => {
    if (secondsLeft > 0 || !test || preview || autoSubmitted.current) return
    autoSubmitted.current = true
    send()
  }, [secondsLeft, test, preview, send])

  const choose = useCallback(
    (optionId: string) => {
      if (!question) return
      setAnswers((a) => ({ ...a, [question.id]: { selected: [optionId] } }))
    },
    [question],
  )

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return
      if (event.key === 'ArrowRight') setIndex((i) => Math.min(questions.length - 1, i + 1))
      else if (event.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1))
      else if (question && !isTrueFalse(question)) {
        const key = event.key.toUpperCase()
        const at = /^[1-8]$/.test(key) ? Number(key) - 1 : LETTERS.indexOf(key)
        if (at >= 0 && question.options[at]) choose(question.options[at].id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [questions.length, question, choose])

  function confirmSubmit() {
    if (preview) return
    const missing = questions.map((q, i) => (isAnswered(q, answers) ? null : i + 1)).filter((n): n is number => n !== null)
    modal.confirm({
      title: missing.length ? `Còn ${missing.length} câu chưa trả lời` : 'Nộp bài?',
      content: missing.length
        ? `Câu ${missing.slice(0, 12).join(', ')}${missing.length > 12 ? '…' : ''} chưa trả lời sẽ tính là sai. Em vẫn muốn nộp?`
        : test
          ? 'Sau khi nộp em không sửa được nữa.'
          : 'Em đã trả lời hết các câu.',
      okText: 'Nộp bài',
      cancelText: missing.length ? 'Làm tiếp' : 'Xem lại',
      zIndex: 3300,
      onOk: send,
    })
  }

  function confirmExit() {
    if (preview || answered === 0) {
      onExit()
      return
    }
    modal.confirm({
      title: 'Thoát bài làm?',
      content: 'Các câu đã chọn sẽ không được lưu.',
      okText: 'Thoát',
      okButtonProps: { danger: true },
      cancelText: 'Làm tiếp',
      zIndex: 3300,
      onOk: onExit,
    })
  }

  if (questions.length === 0)
    return (
      <div className="lpx lpx--empty">
        <Alert
          type="warning"
          showIcon
          message="Nhiệm vụ này chưa có câu hỏi"
          description={preview ? 'Bổ sung câu từ kho đề trước khi công bố.' : 'Em báo thầy/cô bổ sung câu hỏi rồi làm sau nhé.'}
        />
        <Button onClick={onExit}>Quay lại</Button>
      </div>
    )

  const trueFalse = isTrueFalse(question)
  const hintCount = shownHints[question.id] ?? 0
  const lowTime = secondsLeft <= 60
  const attemptsLeft = Math.max(0, activity.maxAttempts - activity.attemptCount)
  const practice = activity.status === 'COMPLETED' || activity.status === 'SKIPPED'

  return (
    <div className="lpx" role="region" aria-label={activity.title}>
      <header className="lpx-top">
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={confirmExit} className="lpx-exit">
          {preview ? 'Đóng' : 'Thoát'}
        </Button>
        <div className="lpx-title">
          <span className="lpx-eyebrow">
            {kindLabel[activity.kind]}
            {context ? ` · ${context}` : ''}
          </span>
          <h2>{activity.title}</h2>
        </div>
        <div className={`lpx-clock${lowTime && test ? ' is-low' : ''}`} aria-live="polite">
          <ClockCircleOutlined /> {secondsLeft > 0 ? formatClock(secondsLeft) : 'Hết giờ'}
        </div>
      </header>
      <Progress className="lpx-progress" percent={Math.round((answered / questions.length) * 100)} showInfo={false} size="small" />
      {preview && <div className="lpx-preview-ribbon">Bản xem trước của giáo viên · không ghi kết quả</div>}
      {!preview && practice && <div className="lpx-preview-ribbon">Làm lại để luyện tập · không thay đổi kết quả đã ghi</div>}

      <div className="lpx-body">
        <main className="lpx-main">
          <section className="lpx-card" aria-labelledby="lpx-q-title">
            <div className="lpx-card-head">
              <span id="lpx-q-title" className="lpx-qno">
                Câu {index + 1}
                <small>/{questions.length}</small>
              </span>
              <Tag>{levelLabel[question.level] ?? question.level}</Tag>
              {trueFalse && <Tag color="blue">Đúng / Sai</Tag>}
              <Button
                type="text"
                size="small"
                className="lpx-flag"
                icon={flagged.has(question.id) ? <FlagFilled /> : <FlagOutlined />}
                aria-pressed={flagged.has(question.id)}
                onClick={() =>
                  setFlagged((f) => {
                    const next = new Set(f)
                    if (next.has(question.id)) next.delete(question.id)
                    else next.add(question.id)
                    return next
                  })
                }
              >
                {flagged.has(question.id) ? 'Đã đánh dấu' : 'Đánh dấu xem lại'}
              </Button>
            </div>

            <LearningPathRichText text={question.content} className="lpx-stem" />

            {trueFalse ? (
              <ul className="lpx-statements">
                {question.options.map((option, i) => {
                  const value = answers[question.id]?.statements?.[option.id]
                  const set = (v: boolean) =>
                    setAnswers((a) => ({ ...a, [question.id]: { statements: { ...a[question.id]?.statements, [option.id]: v } } }))
                  return (
                    <li key={option.id} className="lpx-statement">
                      <span className="lpx-letter">{String.fromCharCode(97 + i)})</span>
                      <LearningPathRichText text={option.content} className="lpx-statement-text" />
                      <span className="lpx-tf" role="radiogroup" aria-label={`Ý ${String.fromCharCode(97 + i)}`}>
                        <button type="button" role="radio" aria-checked={value === true} className={value === true ? 'is-on is-true' : ''} onClick={() => set(true)}>
                          Đúng
                        </button>
                        <button type="button" role="radio" aria-checked={value === false} className={value === false ? 'is-on is-false' : ''} onClick={() => set(false)}>
                          Sai
                        </button>
                      </span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="lpx-options" role="radiogroup" aria-labelledby="lpx-q-title">
                {question.options.map((option, i) => {
                  const on = answers[question.id]?.selected?.[0] === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={`lpx-option${on ? ' is-on' : ''}`}
                      onClick={() => choose(option.id)}
                    >
                      <span className="lpx-letter">{LETTERS[i]}</span>
                      <LearningPathRichText text={option.content} className="lpx-option-text" />
                    </button>
                  )
                })}
              </div>
            )}

            {question.hints.length > 0 && (
              <div className="lpx-hints">
                {question.hints.slice(0, hintCount).map((hint, i) => (
                  <p key={i}>
                    <BulbOutlined /> <LearningPathRichText text={hint} />
                  </p>
                ))}
                {hintCount < question.hints.length && (
                  <Button size="small" icon={<BulbOutlined />} onClick={() => setShownHints((h) => ({ ...h, [question.id]: hintCount + 1 }))}>
                    Xem gợi ý {hintCount + 1}/{question.hints.length}
                  </Button>
                )}
              </div>
            )}
          </section>

          <nav className="lpx-nav" aria-label="Chuyển câu">
            <Button size="large" icon={<LeftOutlined />} disabled={index === 0} onClick={() => setIndex(index - 1)}>
              Câu trước
            </Button>
            {index < questions.length - 1 ? (
              <Button size="large" type="primary" ghost onClick={() => setIndex(index + 1)}>
                Câu sau <RightOutlined />
              </Button>
            ) : (
              <Button size="large" type="primary" loading={submitting} disabled={preview} onClick={confirmSubmit}>
                Nộp bài
              </Button>
            )}
          </nav>
        </main>

        <aside className="lpx-side" aria-label="Danh sách câu">
          <div className="lpx-side-card">
            <div className="lpx-side-stat">
              <span>Đã trả lời</span>
              <b>
                {answered}/{questions.length}
              </b>
            </div>
            {activity.passThresholdPercent > 0 && (
              <div className="lpx-side-stat">
                <span>Cần đạt</span>
                <b>{activity.passThresholdPercent}%</b>
              </div>
            )}
            {!preview && (
              <div className="lpx-side-stat">
                <span>{practice ? 'Chế độ' : 'Lượt làm còn'}</span>
                <b>{practice ? 'Luyện tập' : attemptsLeft}</b>
              </div>
            )}
          </div>
          <div className="lpx-grid">
            {questions.map((q, i) => {
              const done = isAnswered(q, answers)
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`lpx-cell${done ? ' is-done' : ''}${i === index ? ' is-current' : ''}${flagged.has(q.id) ? ' is-flagged' : ''}`}
                  aria-label={`Câu ${i + 1}${done ? ', đã trả lời' : ''}${flagged.has(q.id) ? ', đã đánh dấu' : ''}`}
                  aria-current={i === index ? 'step' : undefined}
                  onClick={() => setIndex(i)}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>
          <ul className="lpx-legend">
            <li><span className="lpx-dot is-done" /> Đã trả lời</li>
            <li><span className="lpx-dot is-flagged" /> Đánh dấu</li>
            <li><span className="lpx-dot" /> Chưa làm</li>
          </ul>
          <Button block size="large" type={allAnswered ? 'primary' : 'default'} loading={submitting} disabled={preview} onClick={confirmSubmit}>
            {preview ? 'Xem trước – không nộp' : 'Nộp bài'}
          </Button>
          <p className="lpx-keys">Phím tắt: ← → chuyển câu, A–D chọn đáp án</p>
        </aside>
      </div>
    </div>
  )
}

interface ExamResultProps {
  activity: LearningActivity
  result: SubmitActivityResult
  /** What the student picked (kept by the caller), to show next to the right answer. */
  answers: QuizAnswers | null
  onRetry: () => void
  onClose: () => void
}

/** Full-page result: score, pass state, plan changes, then every question with the student's choice and the answer. */
export function ExamResult({ activity, result, answers, onRetry, onClose }: ExamResultProps) {
  const gated = activity.passThresholdPercent > 0
  const practice = Boolean(result.isPractice)
  const canRetry = result.status === 'AVAILABLE' && !practice
  const correct = result.items.filter((i) => i.correct).length
  const passed = !gated || result.passed !== false
  const byId = new Map(result.items.map((i) => [i.itemId, i]))
  const questions = result.revealedContent?.questions ?? activity.content.questions ?? []
  const revealed = Boolean(result.revealedContent?.questions)
  const score = Math.round(result.scorePercent)

  return (
    <div className="lpx lpx-result">
      <header className="lpx-top">
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={onClose} className="lpx-exit">
          Về lộ trình
        </Button>
        <div className="lpx-title">
          <span className="lpx-eyebrow">Kết quả · {kindLabel[activity.kind]}</span>
          <h2>{activity.title}</h2>
        </div>
      </header>

      <div className="lpx-result-body">
        <section className={`lpx-score ${canRetry ? 'is-retry' : passed ? 'is-pass' : 'is-fail'}`}>
          <Progress type="circle" percent={score} size={132} format={() => `${score}%`} strokeColor={canRetry ? '#d97706' : passed ? '#16a34a' : '#64748b'} />
          <div className="lpx-score-text">
            <h3>
              {practice
                ? 'Kết quả luyện tập'
                : canRetry
                  ? `Chưa đạt ${activity.passThresholdPercent}%`
                  : gated && result.passed === false
                    ? 'Đã hết lượt làm'
                    : 'Hoàn thành!'}
            </h3>
            <p>
              Đúng {correct}/{result.items.length} câu
              {canRetry ? ` · còn ${result.attemptsLeft} lượt làm` : ''}
              {practice ? ' · lần làm lại này không thay đổi kết quả đã ghi' : ''}
              {!practice && !canRetry && gated && result.passed === false ? ' · em vẫn được đi tiếp, thầy/cô sẽ xem lại phần này' : ''}
            </p>
            <div className="lp-live-actions lp-live-actions--start">
              {(canRetry || practice) && (
                <Button type="primary" size="large" onClick={onRetry}>
                  Làm lại
                </Button>
              )}
              <Button size="large" type={canRetry || practice ? 'default' : 'primary'} onClick={onClose}>
                Về lộ trình
              </Button>
            </div>
          </div>
        </section>

        {result.planChanges.length > 0 && (
          <Alert
            type="info"
            showIcon
            message="Lộ trình đã được điều chỉnh cho em"
            description={
              <ul className="lp-live-changes">
                {result.planChanges.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            }
          />
        )}
        {result.pathStatus === 'COMPLETED' && !practice && (
          <Alert type="success" showIcon message="Em đã hoàn thành cả lộ trình. Xem tab Kết quả để so sánh trước và sau." />
        )}

        <section className="lpx-review" aria-labelledby="lpx-review-title">
          <h3 id="lpx-review-title">Xem lại từng câu</h3>
          {!revealed && <p className="lp-live-muted">Đáp án đúng sẽ hiện khi em hoàn thành nhiệm vụ (đạt hoặc hết lượt).</p>}
          <ol className="lpx-review-list">
            {questions.map((q, i) => {
              const item = byId.get(q.id)
              const mine = answers?.[q.id]
              return (
                <li key={q.id} className={`lpx-review-item ${item?.correct ? 'is-right' : 'is-wrong'}`}>
                  <div className="lpx-card-head">
                    <span className="lpx-qno">Câu {i + 1}</span>
                    {item?.correct ? (
                      <Tag icon={<CheckCircleFilled />} color="success">Đúng</Tag>
                    ) : (
                      <Tag icon={<CloseCircleFilled />} color="error">
                        {item && item.earned > 0 ? `Đúng một phần · ${formatPercent(item.earned * 100)}` : 'Sai'}
                      </Tag>
                    )}
                  </div>
                  <LearningPathRichText text={q.content} />
                  <ul className="lpx-review-options">
                    {q.options.map((o, oi) => {
                      const picked = isTrueFalse(q) ? mine?.statements?.[o.id] : mine?.selected?.includes(o.id)
                      return (
                        <li
                          key={o.id}
                          className={
                            picked === true && !isTrueFalse(q)
                              ? item?.correct
                                ? 'is-key'
                                : 'is-picked'
                              : revealed && o.isCorrect
                                ? 'is-key'
                                : undefined
                          }
                        >
                          <span className="lpx-letter">{isTrueFalse(q) ? `${String.fromCharCode(97 + oi)})` : LETTERS[oi]}</span>
                          <LearningPathRichText text={o.content} />
                          {isTrueFalse(q) ? (
                            <span className="lpx-review-tf">
                              Em chọn: <b>{picked === undefined ? '—' : picked ? 'Đúng' : 'Sai'}</b>
                              {revealed && <> · Đáp án: <b>{o.isCorrect ? 'Đúng' : 'Sai'}</b></>}
                            </span>
                          ) : (
                            <span className="lpx-review-tf">
                              {picked ? 'Em chọn' : ''}
                              {revealed && o.isCorrect ? `${picked ? ' · ' : ''}Đáp án đúng` : ''}
                            </span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                  {revealed && q.explanation && <p className="lp-live-muted">Lời giải: {q.explanation}</p>}
                </li>
              )
            })}
          </ol>
        </section>
      </div>
    </div>
  )
}
