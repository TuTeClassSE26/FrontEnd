import { useState } from 'react'
import { CheckCircleFilled } from '@ant-design/icons'
import { Alert, Button } from 'antd'
import type { TeacherPathAction, TeacherPathActionResult } from '../../hooks/useLearningPathQueries'
import type { LearningPathDetail } from '../../types/learningPathApi.types'
import { emptyPractice, groupGapsByStage, publishGaps, questionsWithoutHints, totalMissing } from '../../utils/learningPathPresentation'

type StepKey = 'gaps' | 'extras'
type GapPhase = 'pick' | 'short'
type GapChoice = 'bank' | 'skip'
type ShortChoice = 'ai' | 'skip'
type CardChoice = 'cards' | 'enrich' | 'skip'
type HintChoice = 'hints' | 'skip'

interface Outcome {
  name: string
  text: string
  warn: boolean
}

interface Option<T extends string> {
  value: T
  title: string
  desc: string
  recommended?: boolean
}

interface Props {
  detail: LearningPathDetail
  busy: boolean
  /** The teacher has knowledge cards to apply (otherwise only the AI can write them). */
  canUseCards: boolean
  onRun: (kind: TeacherPathAction) => Promise<TeacherPathActionResult | null>
  /** Leave the review and show the plan. */
  onFinish: () => void
}

function stillShort(detail: LearningPathDetail) {
  return publishGaps(detail).length > 0 || totalMissing(detail) > 0
}

function OptionGroup<T extends string>({
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string
  value: T
  options: Option<T>[]
  disabled: boolean
  onChange: (value: T) => void
}) {
  return (
    <div className="lp-review-group" role="radiogroup" aria-label={label}>
      <span className="lp-review-group-label">{label}</span>
      <div className="lp-review-options">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            disabled={disabled}
            className={`lp-review-option${value === option.value ? ' is-selected' : ''}`}
            onClick={() => onChange(option.value)}
          >
            <span className="lp-review-option-top">
              <span className="lp-review-radio" aria-hidden="true" />
              <b>{option.title}</b>
            </span>
            {option.recommended && <span className="lp-review-rec">Khuyên dùng</span>}
            <span className="lp-live-muted">{option.desc}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

/**
 * Step-by-step review of a fresh draft: first the missing questions (bank first, then AI for what the bank lacks),
 * then the optional cards and hints. Steps that have nothing to fix are not shown.
 */
export function TeacherLearningPathReview({ detail, busy, canUseCards, onRun, onFinish }: Props) {
  // The steps are fixed when the review opens, so a step does not vanish once its problem is fixed.
  const [steps] = useState<StepKey[]>(() => {
    const list: StepKey[] = []
    if (stillShort(detail)) list.push('gaps')
    if (emptyPractice(detail).length > 0 || questionsWithoutHints(detail) > 0) list.push('extras')
    return list
  })
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<GapPhase>('pick')
  const [gapChoice, setGapChoice] = useState<GapChoice>('bank')
  const [shortChoice, setShortChoice] = useState<ShortChoice>('ai')
  const [cardChoice, setCardChoice] = useState<CardChoice>(canUseCards ? 'cards' : 'enrich')
  const [hintChoice, setHintChoice] = useState<HintChoice>('hints')
  const [bankAdded, setBankAdded] = useState(0)
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({})

  const current = steps[index] as StepKey | undefined
  const isDone = current === undefined
  const gapGroups = groupGapsByStage(detail, publishGaps(detail))
  const missing = Math.max(
    totalMissing(detail),
    gapGroups.reduce((sum, g) => sum + g.missing, 0),
  )
  const emptyCards = emptyPractice(detail).length
  const hintless = questionsWithoutHints(detail)

  function record(key: string, outcome: Outcome) {
    setOutcomes((all) => ({ ...all, [key]: outcome }))
  }

  function next() {
    setPhase('pick')
    setIndex((i) => i + 1)
  }

  function back() {
    if (phase === 'short') setPhase('pick')
    else {
      setPhase('pick')
      setIndex((i) => Math.max(0, i - 1))
    }
  }

  async function applyGaps() {
    if (phase === 'pick') {
      if (gapChoice === 'skip') {
        record('gaps', { name: 'Câu hỏi còn thiếu', text: `Giữ nguyên · thiếu ${missing} câu`, warn: true })
        next()
        return
      }
      const result = await onRun('bank')
      if (!result) return
      setBankAdded(result.added ?? 0)
      if (stillShort(result.detail)) setPhase('short')
      else {
        record('gaps', { name: 'Câu hỏi còn thiếu', text: `Lấy ${result.added ?? 0} câu từ kho đề`, warn: false })
        next()
      }
      return
    }
    if (shortChoice === 'skip') {
      record('gaps', { name: 'Câu hỏi còn thiếu', text: `Lấy ${bankAdded} câu từ kho đề · còn thiếu ${missing}`, warn: true })
      next()
      return
    }
    const result = await onRun('fill')
    if (!result) return
    record('gaps', {
      name: 'Câu hỏi còn thiếu',
      text: `Lấy ${bankAdded} câu từ kho đề, AI tạo ${result.added ?? 0} câu`,
      warn: stillShort(result.detail),
    })
    next()
  }

  async function applyExtras() {
    if (emptyCards > 0) {
      if (cardChoice === 'skip') record('cards', { name: 'Thẻ kiến thức', text: `Bỏ qua · ${emptyCards} nhiệm vụ sẽ bị bỏ khỏi lộ trình`, warn: true })
      else {
        const result = await onRun(cardChoice === 'cards' ? 'cards' : 'enrich')
        if (!result) return
        record('cards', {
          name: 'Thẻ kiến thức',
          text: cardChoice === 'cards' ? 'Dựng lại từ kho thẻ kiến thức' : 'AI đã viết thẻ và mô tả buổi học',
          warn: false,
        })
      }
    }
    if (hintless > 0) {
      if (hintChoice === 'skip') record('hints', { name: 'Gợi ý luyện tập', text: 'Bỏ qua', warn: true })
      else {
        const result = await onRun('hints')
        if (!result) return
        record('hints', { name: 'Gợi ý luyện tập', text: `AI đã tạo ${result.added ?? 0} gợi ý`, warn: false })
      }
    }
    next()
  }

  const stepNames: Record<StepKey, string> = { gaps: 'Câu hỏi còn thiếu', extras: 'Thẻ và gợi ý' }
  const applyLabel =
    current === 'gaps'
      ? phase === 'pick'
        ? gapChoice === 'skip'
          ? 'Bỏ qua và tiếp tục'
          : 'Lấy từ kho đề'
        : shortChoice === 'skip'
          ? 'Bỏ qua và tiếp tục'
          : 'Tạo bằng AI và tiếp tục'
      : 'Áp dụng và hoàn tất'
  const canBack = !isDone && (phase === 'short' || index > 0)

  return (
    <section className="lp-review" aria-label="Rà soát lộ trình">
      {steps.length > 1 && (
        <ol className="lp-review-steps">
          {steps.map((key, i) => (
            <li key={key} className={`lp-review-step${i < index || isDone ? ' is-done' : i === index ? ' is-current' : ''}`} aria-current={i === index && !isDone ? 'step' : undefined}>
              <span className="lp-review-step-dot" aria-hidden="true">
                {i < index || isDone ? <CheckCircleFilled /> : i + 1}
              </span>
              {stepNames[key]}
            </li>
          ))}
        </ol>
      )}

      {isDone ? (
        <div className="lp-review-card">
          <div className="lp-review-done-head">
            <CheckCircleFilled className="lp-plan-ok" aria-hidden="true" />
            <div className="lp-mgr-stack">
              <h3>Lộ trình đã sẵn sàng</h3>
              <span className="lp-live-muted">{Object.keys(outcomes).length > 0 ? 'Đây là những gì đã được xử lý.' : 'Lộ trình đã đủ nội dung, không cần bổ sung.'}</span>
            </div>
          </div>
          {Object.keys(outcomes).length > 0 && (
            <ul className="lp-review-summary">
              {Object.entries(outcomes).map(([key, o]) => (
                <li key={key}>
                  <b>{o.name}</b>
                  <span className={`lp-review-chip${o.warn ? ' is-warn' : ' is-ok'}`}>{o.text}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="lp-live-actions">
            <Button type="primary" onClick={onFinish}>
              Xem tổng quan lộ trình
            </Button>
          </div>
        </div>
      ) : (
        <div className="lp-review-card">
          {current === 'gaps' ? (
            <>
              <div className="lp-review-head">
                {steps.length > 1 && (
                  <span className="lp-live-eyebrow">
                    Bước {index + 1} / {steps.length}
                  </span>
                )}
                <h3>{phase === 'pick' ? `${missing} câu hỏi còn thiếu` : 'Kho đề chưa đủ câu'}</h3>
                <p className="lp-live-muted">
                  {phase === 'pick'
                    ? 'Một số nhiệm vụ luyện tập chưa đủ câu cho học sinh. Hệ thống sẽ thử lấy từ kho đề của bạn trước.'
                    : `Đã lấy ${bankAdded} câu từ kho đề.`}
                </p>
              </div>
              {phase === 'short' && (
                <Alert
                  type="warning"
                  showIcon
                  message={`Kho đề không có thêm câu phù hợp cho ${gapGroups.length} bài dưới đây. Bạn có thể để AI tạo bù hoặc bỏ qua.`}
                />
              )}
              <ul className="lp-review-list">
                {gapGroups.map((g) => (
                  <li key={g.stageId}>
                    <span>{g.title}</span>
                    <span className="lp-review-chip is-warn">thiếu {g.missing} câu</span>
                  </li>
                ))}
              </ul>
              {phase === 'pick' ? (
                <OptionGroup<GapChoice>
                  label="Bạn muốn xử lý thế nào?"
                  value={gapChoice}
                  disabled={busy}
                  onChange={setGapChoice}
                  options={[
                    { value: 'bank', title: 'Lấy từ kho đề', desc: 'Chọn câu đúng bài, đúng mức độ, không trùng câu đã có.', recommended: true },
                    { value: 'skip', title: 'Bỏ qua', desc: 'Giao với số câu hiện có.' },
                  ]}
                />
              ) : (
                <OptionGroup<ShortChoice>
                  label="Phần còn thiếu, bạn muốn…"
                  value={shortChoice}
                  disabled={busy}
                  onChange={setShortChoice}
                  options={[
                    { value: 'ai', title: `Để AI tạo bù ${missing} câu`, desc: 'AI tự kiểm tra đáp án, có thể mất vài phút.', recommended: true },
                    { value: 'skip', title: 'Bỏ qua', desc: 'Giao với số câu hiện có.' },
                  ]}
                />
              )}
            </>
          ) : (
            <>
              <div className="lp-review-head">
                {steps.length > 1 && (
                  <span className="lp-live-eyebrow">
                    Bước {index + 1} / {steps.length}
                  </span>
                )}
                <h3>Thẻ kiến thức và gợi ý</h3>
                <p className="lp-live-muted">Hai phần giúp bài học sinh động hơn, có thể bỏ qua nếu bạn muốn giao ngay.</p>
              </div>
              {emptyCards > 0 && (
                <OptionGroup<CardChoice>
                  label={`${emptyCards} nhiệm vụ chưa có thẻ (dùng cho trò chơi ghi nhớ, nối câu)`}
                  value={cardChoice}
                  disabled={busy}
                  onChange={setCardChoice}
                  options={[
                    ...(canUseCards ? [{ value: 'cards' as const, title: 'Lấy từ kho thẻ', desc: 'Dùng thẻ bạn đã soạn trong kho thẻ kiến thức.', recommended: true }] : []),
                    { value: 'enrich', title: 'AI viết thẻ', desc: 'Soạn thẻ và mô tả buổi học. Chỉ đổi phần học sinh chưa làm.', recommended: !canUseCards },
                    { value: 'skip', title: 'Bỏ qua', desc: 'Các nhiệm vụ này sẽ bị bỏ khỏi lộ trình.' },
                  ]}
                />
              )}
              {hintless > 0 && (
                <OptionGroup<HintChoice>
                  label={`${hintless} câu luyện tập chưa có gợi ý`}
                  value={hintChoice}
                  disabled={busy}
                  onChange={setHintChoice}
                  options={[
                    { value: 'hints', title: 'AI tạo gợi ý', desc: 'Gợi ý từng bước, không lộ đáp án.', recommended: true },
                    { value: 'skip', title: 'Bỏ qua', desc: 'Học sinh làm bài không có gợi ý.' },
                  ]}
                />
              )}
            </>
          )}
          <div className="lp-review-foot">
            {canBack ? (
              <Button disabled={busy} onClick={back}>
                Quay lại
              </Button>
            ) : (
              <span />
            )}
            <Button type="primary" loading={busy} onClick={() => void (current === 'gaps' ? applyGaps() : applyExtras())}>
              {applyLabel}
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}
