import { useEffect, useMemo, useState } from 'react'
import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import { StudentGameSwitcher } from './StudentGameSwitcher'
import type { StudentLearningPathFlow } from '../../hooks/useStudentLearningPath'
import type {
  FillBlankSegment,
  StudentFillBlankRow,
} from '../../types/studentLearningPath.types'
import {
  formatTimer,
  isBlankAnswerCorrect,
  prettyFormatTypedMath,
  ROW_THEME_STYLES,
} from '../../utils/studentFillBlank.utils'
import { trueFalsePages } from '../../utils/liveExtraGames'
import { BingoRichText } from './bingo/BingoMath'

interface StudentFillBlankViewProps {
  flow: StudentLearningPathFlow
}

export function StudentFillBlankView({ flow }: StudentFillBlankViewProps) {
  const {
    state,
    backToStageDetail,
    awardCorrectAnswers,
  } = flow

  const exercise = state.fillBlankExercise
  const live = flow.live
  const liveFill = Boolean(live?.fillBlankActivityId)
  const liveTf = Boolean(live?.trueFalse)
  /** Live Đúng / Sai: the right answers arrive from `/check` after the student checks. */
  const [tfKey, setTfKey] = useState<Record<string, { correct: boolean; explanation: string }> | null>(null)
  const [busy, setBusy] = useState(false)
  const tfRight = (q: { id: string; correctAnswer: boolean }) => (tfKey ? tfKey[q.id]?.correct ?? false : q.correctAnswer)
  /** Đúng / Sai is shown a few questions at a time (≤ 8 rows, a question is never split). */
  const tfPages = useMemo(() => trueFalsePages(exercise.trueFalseQuestions), [exercise.trueFalseQuestions])
  const [tfPage, setTfPage] = useState(0)
  const tfPageIndex = Math.min(tfPage, Math.max(0, tfPages.length - 1))

  // Collect all blank segments in order
  const allBlanks = useMemo(() => {
    const list: Array<{
      id: string
      rowId: string
      rowOrder: number
      expected: string
      accepted: string[]
    }> = []
    exercise.rows.forEach((row) => {
      row.segments.forEach((seg) => {
        if (seg.type === 'blank') {
          list.push({
            id: seg.id,
            rowId: row.id,
            rowOrder: row.order,
            expected: seg.expected,
            accepted: seg.accepted,
          })
        }
      })
    })
    return list
  }, [exercise.rows])

  // Mode: 'fill-blank' (default 100% matching Image 2) or 'true-false' (consolidation step)
  const [subMode, setSubMode] = useState<'fill-blank' | 'true-false'>(flow.fillBlankStartMode)

  // Values of each blank: { [blankId]: string }
  const [values, setValues] = useState<Record<string, string>>({})
  const [activeBlankId, setActiveBlankId] = useState<string | null>(
    allBlanks[0]?.id ?? null,
  )
  const [dragOverBlankId, setDragOverBlankId] = useState<string | null>(null)
  const [isChecked, setIsChecked] = useState<boolean>(false)
  const [validationWarning, setValidationWarning] = useState<string | null>(null)

  // True/False consolidation answers: { [questionId]: boolean }
  const [tfAnswers, setTfAnswers] = useState<Record<string, boolean>>({})
  const [isTfChecked, setIsTfChecked] = useState<boolean>(false)
  const [tfWarning, setTfWarning] = useState<string | null>(null)

  // Countdown timer (04:32)
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    exercise.initialSeconds || 272,
  )

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  // Count how many rows have all their blanks filled
  const completedFormulaRowsCount = useMemo(() => {
    return exercise.rows.filter((row) =>
      row.segments.every(
        (seg) => seg.type !== 'blank' || Boolean(values[seg.id]?.trim()),
      ),
    ).length
  }, [exercise.rows, values])

  const answeredTfCount = Object.keys(tfAnswers).length

  // Progress bar display ("4 / 8 câu" by default as in Image 2, or dynamic as student completes)
  const displayedProgressCount = useMemo(() => {
    const totalAnswered = completedFormulaRowsCount + answeredTfCount
    if (totalAnswered === 0) {
      return exercise.initialCompletedCount // 4 / 8 câu matching reference screenshot
    }
    return Math.min(exercise.totalQuestions, Math.max(exercise.initialCompletedCount, totalAnswered))
  }, [
    completedFormulaRowsCount,
    answeredTfCount,
    exercise.initialCompletedCount,
    exercise.totalQuestions,
  ])

  const progressPercent = Math.round(
    (displayedProgressCount / exercise.totalQuestions) * 100,
  )

  // Fill a specific blank and move focus to the next empty blank
  function fillBlankValue(blankId: string, newValue: string, advanceFocus = true) {
    const formatted = prettyFormatTypedMath(newValue)
    setValues((prev) => {
      const next = { ...prev, [blankId]: formatted }
      if (advanceFocus) {
        const currentIndex = allBlanks.findIndex((b) => b.id === blankId)
        const nextEmpty =
          allBlanks
            .slice(currentIndex + 1)
            .find((b) => !next[b.id]?.trim()) ??
          allBlanks.find((b) => !next[b.id]?.trim())
        if (nextEmpty) {
          setActiveBlankId(nextEmpty.id)
        }
      }
      return next
    })
    setIsChecked(false)
    setValidationWarning(null)
  }

  // Click a word bank pill ("Các từ gợi ý")
  function handleClickWordBank(word: string) {
    const targetBlankId =
      activeBlankId && allBlanks.some((b) => b.id === activeBlankId)
        ? activeBlankId
        : allBlanks.find((b) => !values[b.id]?.trim())?.id ?? allBlanks[0]?.id

    if (!targetBlankId) return
    fillBlankValue(targetBlankId, word, true)
  }

  // Auto-fill sample answers so user can quickly test grading if needed
  function handleAutoFillSample() {
    const next: Record<string, string> = {}
    allBlanks.forEach((b) => {
      next[b.id] = b.expected
    })
    setValues(next)
    setValidationWarning(null)
    setIsChecked(false)
  }

  // Reset all blanks ("Làm lại")
  function handleReset() {
    if (subMode === 'true-false') {
      if (tfKey) return // live: the attempt is already recorded
      setTfAnswers({})
      setIsTfChecked(false)
      setTfWarning(null)
      return
    }
    setValues({})
    setIsChecked(false)
    setValidationWarning(null)
    setActiveBlankId(allBlanks[0]?.id ?? null)
  }

  // Check results ("Kiểm tra kết quả")
  async function handleCheckResults() {
    if (busy) return
    if (subMode === 'true-false') {
      const unansweredTf = exercise.trueFalseQuestions.filter(
        (q) => tfAnswers[q.id] === undefined,
      )
      if (unansweredTf.length > 0) {
        setTfWarning(
          `Học sinh phải trả lời tất cả câu hỏi, không được bỏ qua câu! (Còn ${unansweredTf.length} nhận định chưa chọn Đúng/Sai)`,
        )
        // Open the first page that still has an unanswered row.
        const firstMissing = tfPages.findIndex((page) => page.some((q) => tfAnswers[q.id] === undefined))
        if (firstMissing >= 0) setTfPage(firstMissing)
        return
      }
      setTfWarning(null)
      let key = tfKey
      if (liveTf && live && !key) {
        setBusy(true)
        key = await live.finishTrueFalse(tfAnswers)
        setBusy(false)
        if (!key) return
        setTfKey(key)
      }
      const right = (q: { id: string; correctAnswer: boolean }) => (key ? key[q.id]?.correct ?? false : q.correctAnswer)
      setIsTfChecked(true)
      awardCorrectAnswers(
        exercise.trueFalseQuestions
          .filter((q) => tfAnswers[q.id] === right(q))
          .map((q) => `fb-tf:${q.id}`),
      )
      return
    }

    const emptyBlanks = allBlanks.filter((b) => !values[b.id]?.trim())
    if (emptyBlanks.length > 0) {
      setActiveBlankId(emptyBlanks[0].id)
      setValidationWarning(
        `Điều kiện hoàn thành: Học sinh phải trả lời tất cả câu hỏi, không được bỏ qua câu! (Còn ${emptyBlanks.length} ô trống chưa điền)`,
      )
      return
    }

    setValidationWarning(null)
    setIsChecked(true)
    const rightRows = exercise.rows.filter((row) =>
      row.segments.every(
        (seg) =>
          seg.type !== 'blank' ||
          isBlankAnswerCorrect(values[seg.id] ?? '', seg.expected, seg.accepted),
      ),
    )
    awardCorrectAnswers(rightRows.map((row) => `fb:${row.id}`))
    // Live mode: the cards filled right are recorded as known (spaced repetition starts from them).
    if (liveFill && live) {
      setBusy(true)
      await live.finishFillBlank(rightRows.map((row) => row.id))
      setBusy(false)
    }
  }

  // Grading stats when checked
  const correctBlanksCount = useMemo(() => {
    return allBlanks.filter((b) =>
      isBlankAnswerCorrect(values[b.id] ?? '', b.expected, b.accepted),
    ).length
  }, [allBlanks, values])

  const correctRowsCount = useMemo(() => {
    return exercise.rows.filter((row) =>
      row.segments.every(
        (seg) =>
          seg.type !== 'blank' ||
          isBlankAnswerCorrect(values[seg.id] ?? '', seg.expected, seg.accepted),
      ),
    ).length
  }, [exercise.rows, values])

  const correctTfCount = useMemo(() => {
    return exercise.trueFalseQuestions.filter(
      (q) => tfAnswers[q.id] === tfRight(q),
    ).length
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise.trueFalseQuestions, tfAnswers, tfKey])

  const scoreOutOfTen = useMemo(() => {
    if (allBlanks.length === 0) return '0,0'
    const raw = (correctBlanksCount / allBlanks.length) * 10
    return raw.toFixed(1).replace('.', ',')
  }, [allBlanks.length, correctBlanksCount])

  function renderBlankSegment(row: StudentFillBlankRow, seg: Extract<FillBlankSegment, { type: 'blank' }>) {
    const val = values[seg.id] ?? ''
    const isFocused = activeBlankId === seg.id
    const isDragOver = dragOverBlankId === seg.id
    const isCorrect =
      isChecked && isBlankAnswerCorrect(val, seg.expected, seg.accepted)
    const isWrong = isChecked && !isCorrect
    const isMissingWarning = Boolean(validationWarning) && !val.trim()

    return (
      <span
        key={seg.id}
        className={[
          'slp-fb-blank-wrap',
          seg.width ? `slp-fb-blank-wrap--${seg.width}` : 'slp-fb-blank-wrap--md',
        ].join(' ')}
      >
        <span
          className={[
            'slp-fb-blank',
            isFocused ? 'slp-fb-blank--focused' : '',
            isDragOver ? 'slp-fb-blank--dragover' : '',
            val.trim() ? 'slp-fb-blank--filled' : '',
            isCorrect ? 'slp-fb-blank--correct' : '',
            isWrong ? 'slp-fb-blank--wrong' : '',
            isMissingWarning ? 'slp-fb-blank--missing' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          onClick={() => setActiveBlankId(seg.id)}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOverBlankId(seg.id)
          }}
          onDragLeave={() => {
            setDragOverBlankId((prev) => (prev === seg.id ? null : prev))
          }}
          onDrop={(e) => {
            e.preventDefault()
            setDragOverBlankId(null)
            const droppedWord = e.dataTransfer.getData('text/plain')
            if (droppedWord) {
              fillBlankValue(seg.id, droppedWord, true)
            }
          }}
        >
          {seg.width === 'lg' ? (
            <textarea
              value={val}
              rows={2}
              className="slp-fb-blank__input slp-fb-blank__input--long"
              aria-label={`Ô trống câu ${row.order}`}
              placeholder="Bấm hoặc kéo một gợi ý vào đây"
              onFocus={() => setActiveBlankId(seg.id)}
              onChange={(e) => fillBlankValue(seg.id, e.target.value, false)}
            />
          ) : (
            <input
              type="text"
              value={val}
              className="slp-fb-blank__input"
              aria-label={`Ô trống câu ${row.order}`}
              onFocus={() => setActiveBlankId(seg.id)}
              onChange={(e) => fillBlankValue(seg.id, e.target.value, false)}
            />
          )}
          {isChecked && (
            <span
              className={`slp-fb-blank__badge ${
                isCorrect ? 'slp-fb-blank__badge--ok' : 'slp-fb-blank__badge--err'
              }`}
              aria-hidden="true"
            >
              {isCorrect ? '✓' : '✗'}
            </span>
          )}
        </span>

        {isWrong && (
          <span className="slp-fb-blank__ans-tip" title={`Đáp án đúng: ${seg.expected}`}>
            Đáp án: <strong>{seg.expected}</strong>
          </span>
        )}
      </span>
    )
  }

  return (
    <div
      className="slp-fb-stage"
      role="dialog"
      aria-label="Nhiệm vụ Điền vào ô trống"
    >
      {/* Scenic Balcony Lake Background */}
      <img
        src={GAMIFICATION_ASSETS.flashcardBalconyBg}
        alt=""
        className="slp-fb-stage__bg"
      />

      {/* 1. TOP HEADER BAR */}
      <header className="slp-fb-topbar">
        {/* Top-Left: Back Circle + Topic Pill */}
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
            current={subMode}
            onSelectOverride={(key) => {
              // Live: fill-blank (flashcards) and Đúng / Sai (quiz) belong to different tasks.
              if (live) return false
              if (key === 'fill-blank' || key === 'true-false') {
                setSubMode(key)
                return true
              }
              return false
            }}
          />
        </div>

        {/* Top-Center: Lesson Progress Pill ("Tiến độ bài học 4 / 8 câu") */}
        <div className="slp-fb-progress">
          <div className="slp-fb-progress__col">
            <span className="slp-fb-progress__label">Tiến độ bài học</span>
            <div className="slp-fb-progress__bar" aria-hidden="true">
              <div
                className="slp-fb-progress__fill"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
          <strong className="slp-fb-progress__count">
            {displayedProgressCount} / {exercise.totalQuestions} câu
          </strong>
        </div>

        {/* Top-Right: Gamification Stats Pill + Exit ("Thoát") Button */}
        <div className="slp-fb-topbar__right">
          <div className="slp-fb-stats-pill">
            <div className="slp-fb-stat">
              <img
                src={GAMIFICATION_ASSETS.streakFire}
                alt=""
                className="slp-fb-stat__img"
                aria-hidden="true"
              />
              <div className="slp-fb-stat__meta">
                <strong>{state.streakDays}</strong>
                <span>Chuỗi học</span>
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
              <img
                src={GAMIFICATION_ASSETS.achievementMedal}
                alt=""
                className="slp-fb-stat__img"
                aria-hidden="true"
              />
              <div className="slp-fb-stat__meta">
                <strong>{state.completedStagesCount}/{state.totalStagesCount}</strong>
                <span>Huân chương</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="slp-fb-exit-btn"
            onClick={backToStageDetail}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <polyline points="9 3 3 3 3 9" />
              <polyline points="15 21 21 21 21 15" />
            </svg>
            <span>Thoát</span>
          </button>
        </div>
      </header>

      {/* 2. WOODEN BANNER ("Điền vào ô trống") + COUNTDOWN TIMER ("04:32") */}
      <div className="slp-fb-banner-row">
        <div className="slp-fb-wood-banner">
          <img
            src={GAMIFICATION_ASSETS.fillWoodBanner}
            alt=""
            className="slp-fb-wood-banner__bg"
            aria-hidden="true"
          />
          <div className="slp-fb-wood-banner__content">
            <h1>
              {subMode === 'fill-blank'
                ? exercise.title
                : 'Củng cố: Đúng hay Sai'}
            </h1>
            <p>
              {subMode === 'fill-blank'
                ? exercise.subtitle
                : 'Xác định mỗi nhận định toán học dưới đây là Đúng hay Sai.'}
            </p>
          </div>
        </div>

        <div
          className="slp-fb-timer-pill"
          aria-label={`Thời gian còn lại ${formatTimer(remainingSeconds)}`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 1.5" />
            <path d="M9 2h6" />
            <path d="M12 2v3" />
          </svg>
          <strong>{formatTimer(remainingSeconds)}</strong>
        </div>
      </div>

      {/* 3. MAIN BOARD AREA */}
      <div className="slp-fb-board-wrap">
        {subMode === 'fill-blank' ? (
          <div className="slp-fb-board">
            {/* Upper White Card: 5 Formula Rows */}
            <div className="slp-fb-rows-card">
              {exercise.rows.map((row) => {
                const themeStyle = ROW_THEME_STYLES[row.theme]
                return (
                  <div
                    key={row.id}
                    className={`slp-fb-row${row.segments.some((seg) => seg.type === 'blank' && seg.width === 'lg') ? ' slp-fb-row--long' : ''}`}
                    style={{
                      backgroundColor: themeStyle.rowBg,
                      borderColor: themeStyle.rowBorder,
                    }}
                  >
                    <span
                      className="slp-fb-row__num"
                      style={{ backgroundColor: themeStyle.badgeBg }}
                    >
                      {row.order}
                    </span>

                    <div className="slp-fb-row__formula">
                      <span className="slp-fb-row__prefix">{row.promptPrefix}</span>

                      {row.segments.map((seg, idx) =>
                        seg.type === 'text' ? (
                          <span key={`${row.id}-txt-${idx}`} className="slp-fb-row__op">
                            {seg.value}
                          </span>
                        ) : (
                          renderBlankSegment(row, seg)
                        ),
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Lower White Card: Word Bank ("Các từ gợi ý") */}
            <div className="slp-fb-wordbank-card">
              <div className="slp-fb-wordbank-card__head">
                <div className="slp-fb-wordbank-card__title">
                  <img
                    src={GAMIFICATION_ASSETS.fillBulbIcon}
                    alt=""
                    className="slp-fb-wordbank-card__bulb"
                    aria-hidden="true"
                  />
                  <strong>Các từ gợi ý</strong>
                </div>
                <span className="slp-fb-wordbank-card__hint">
                  Kéo thả hoặc nhập để điền vào ô trống
                </span>
              </div>

              <div
                className={`slp-fb-wordbank-card__pills${exercise.wordBank.some((word) => word.length > 24) ? ' slp-fb-wordbank-card__pills--long' : ''}`}
              >
                {exercise.wordBank.map((word) => (
                  <button
                    key={word}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', word)
                    }}
                    className="slp-fb-word-pill"
                    onClick={() => handleClickWordBank(word)}
                  >
                    {word}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Consolidation Sub-Mode: True / False ("Đúng / Sai") */
          <div className="slp-fb-board">
            <div className="slp-fb-rows-card slp-fb-tf-card">
              <div className="slp-fb-tf-card__header">
                <strong>
                  {live
                    ? `Xác định ${exercise.trueFalseQuestions.length} nhận định Đúng hay Sai`
                    : 'Nhiệm vụ củng cố: Xác định nhận định Đúng hay Sai (Câu 6 – 8)'}
                </strong>
                <span>
                  Điều kiện hoàn thành: Trả lời tất cả câu hỏi, không được bỏ qua câu
                </span>
              </div>

              <div className="slp-fb-tf-list">
              {(tfPages[tfPageIndex] ?? []).map((q, rowIndex, pageRows) => {
                const selected = tfAnswers[q.id]
                const startsGroup = Boolean(q.groupTitle) && pageRows[rowIndex - 1]?.group !== q.group
                const isCorrect = isTfChecked && selected === tfRight(q)
                const isWrong =
                  isTfChecked && selected !== undefined && selected !== tfRight(q)

                return (
                  <div key={q.id} className="slp-fb-tf-item">
                  {startsGroup && (
                    <div className="slp-fb-tf-group">
                      <BingoRichText text={q.groupTitle!} />
                    </div>
                  )}
                  <div
                    className={[
                      'slp-fb-tf-row',
                      isCorrect ? 'slp-fb-tf-row--correct' : '',
                      isWrong ? 'slp-fb-tf-row--wrong' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <div className="slp-fb-tf-row__main">
                      <span className="slp-fb-row__num" style={{ backgroundColor: '#2563eb' }}>
                        {q.order}
                      </span>
                      <div className="slp-fb-tf-row__text">
                        <strong><BingoRichText text={q.statement} /></strong>
                        <small>{q.formulaHint}</small>
                      </div>

                      <div className="slp-fb-tf-row__actions">
                        <button
                          type="button"
                          className={[
                            'slp-fb-tf-btn',
                            selected === true ? 'slp-fb-tf-btn--true-active' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          disabled={Boolean(tfKey)}
                          onClick={() => {
                            setTfAnswers((prev) => ({ ...prev, [q.id]: true }))
                            setIsTfChecked(false)
                            setTfWarning(null)
                          }}
                        >
                          ✓ Đúng
                        </button>
                        <button
                          type="button"
                          className={[
                            'slp-fb-tf-btn',
                            selected === false ? 'slp-fb-tf-btn--false-active' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          disabled={Boolean(tfKey)}
                          onClick={() => {
                            setTfAnswers((prev) => ({ ...prev, [q.id]: false }))
                            setIsTfChecked(false)
                            setTfWarning(null)
                          }}
                        >
                          ✗ Sai
                        </button>
                      </div>
                    </div>

                    {isTfChecked && (
                      <div
                        className={`slp-fb-tf-row__feedback ${
                          isCorrect
                            ? 'slp-fb-tf-row__feedback--ok'
                            : 'slp-fb-tf-row__feedback--err'
                        }`}
                      >
                        <BingoRichText
                          text={
                            (tfKey?.[q.id]?.explanation || q.explanation) ||
                            (tfRight(q) ? 'Nhận định này đúng.' : 'Nhận định này sai.')
                          }
                        />
                      </div>
                    )}
                  </div>
                  </div>
                )
              })}
              </div>
              {tfPages.length > 1 && (
                <div className="slp-fb-tf-pager">
                  <button type="button" disabled={tfPageIndex === 0} onClick={() => setTfPage(tfPageIndex - 1)}>
                    ← Trang trước
                  </button>
                  <span>
                    Trang {tfPageIndex + 1}/{tfPages.length} · đã chọn{' '}
                    {exercise.trueFalseQuestions.filter((q) => tfAnswers[q.id] !== undefined).length}/
                    {exercise.trueFalseQuestions.length}
                  </span>
                  <button
                    type="button"
                    disabled={tfPageIndex >= tfPages.length - 1}
                    onClick={() => setTfPage(tfPageIndex + 1)}
                  >
                    Trang sau →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 4. BOTTOM-LEFT BOY SITTING ON BENCH HOLDING BOOK + SPEECH BUBBLE */}
      <div className="slp-fb-hero" aria-hidden="true">
        <div className="slp-fb-speech">
          {isChecked ? (
            <>
              <strong>
                Đúng {correctBlanksCount}/{allBlanks.length} ô ({scoreOutOfTen}/10đ)!
              </strong>
              <span>
                {correctBlanksCount === allBlanks.length
                  ? 'Xuất sắc! Tiếp tục củng cố nhé!'
                  : 'Xem đáp án đúng ở từng ô nhé!'}
              </span>
            </>
          ) : (
            <>
              {subMode === 'true-false' ? (
                <>
                  <span>Đọc kỹ từng nhận định</span>
                  <span>rồi chọn</span>
                  <strong>Đúng hoặc Sai nhé!</strong>
                </>
              ) : live ? (
                <>
                  <span>Kéo hoặc bấm từ gợi ý</span>
                  <span>vào ô trống cạnh</span>
                  <strong>khái niệm đúng nhé!</strong>
                </>
              ) : (
                <>
                  <span>Hãy điền từ</span>
                  <span>thích hợp vào chỗ trống</span>
                  <span>để hoàn thành các</span>
                  <strong>hằng đẳng thức nhé!</strong>
                </>
              )}
            </>
          )}
        </div>
        <img
          src={GAMIFICATION_ASSETS.matchingBoyBook}
          alt=""
          className="slp-fb-hero__img"
        />
      </div>

      {/* Validation or Score Feedback Banner */}
      {(validationWarning || tfWarning) && (
        <div className="slp-fb-alert slp-fb-alert--warn" role="alert">
          <span>⚠️ {validationWarning ?? tfWarning}</span>
          {subMode === 'fill-blank' && !live && (
            <button
              type="button"
              className="slp-fb-alert__quick-btn"
              onClick={handleAutoFillSample}
            >
              ⚡ Điền nhanh đáp án mẫu
            </button>
          )}
        </div>
      )}

      {subMode === 'fill-blank' && isChecked && (
        <div className="slp-fb-alert slp-fb-alert--result" role="status">
          <span>
            🎯 <strong>Kết quả ghi nhận:</strong> Điểm số <strong>{scoreOutOfTen}/10</strong> • Số câu đúng:{' '}
            <strong>
              {correctRowsCount}/{exercise.rows.length} công thức ({correctBlanksCount}/
              {allBlanks.length} ô trống)
            </strong>
          </span>
          {!live && <button
            type="button"
            className="slp-fb-alert__next-btn"
            onClick={() => setSubMode('true-false')}
          >
            Nhiệm vụ củng cố: Đúng / Sai (Câu 6–8) →
          </button>}
        </div>
      )}

      {subMode === 'true-false' && isTfChecked && (
        <div className="slp-fb-alert slp-fb-alert--result" role="status">
          <span>
            🏆 <strong>Hoàn thành củng cố:</strong> Đúng{' '}
            <strong>
              {correctTfCount}/{exercise.trueFalseQuestions.length} nhận định
            </strong>{' '}
            • Đã ghi nhận điểm theo tiêu chí giáo viên!
          </span>
          {!live && (
            <button
              type="button"
              className="slp-fb-alert__next-btn"
              onClick={() => setSubMode('fill-blank')}
            >
              ← Quay lại Điền vào ô trống
            </button>
          )}
        </div>
      )}

      {/* 5. BOTTOM ACTION BAR ("Làm lại" | "Kiểm tra kết quả") */}
      <footer className="slp-fb-footer">
        <button
          type="button"
          className="slp-fb-retry-btn"
          onClick={handleReset}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 16h5v5" />
          </svg>
          <span>Làm lại</span>
        </button>

        <button
          type="button"
          className="slp-fb-check-btn"
          disabled={busy || (subMode === 'true-false' && Boolean(tfKey))}
          onClick={() => void handleCheckResults()}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>Kiểm tra kết quả</span>
        </button>
      </footer>
    </div>
  )
}

