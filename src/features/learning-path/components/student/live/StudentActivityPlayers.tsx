import { useMemo, useState } from 'react'
import { BulbOutlined, CheckCircleFilled, CloseCircleFilled } from '@ant-design/icons'
import { Alert, Button, Empty, Progress, Radio, Result, Tag } from 'antd'
import type {
  FlashcardCard,
  LearningActivity,
  MatchingSideItem,
  QuizQuestionView,
  SubmitActivityPayload,
  SubmitActivityResult,
} from '../../../types/learningPathApi.types'
import {
  answeredCount,
  attemptsLeftOf,
  buildQuizSubmission,
  isFinished as isFinishedActivity,
  isTrueFalse,
  kindLabel,
  levelLabel,
  type QuizAnswers,
} from '../../../utils/learningPathPresentation'
import { ActivityContentPreview } from '../../shared/ActivityContentPreview'
import { LearningPathRichText } from '../../shared/LearningPathRichText'

interface PlayerProps {
  activity: LearningActivity
  submitting: boolean
  onSubmit: (payload: SubmitActivityPayload) => void
}

/** Picks the player for the activity kind. */
export function StudentActivityPlayer(props: PlayerProps) {
  const { activity } = props
  if (activity.kind === 'FLASHCARD') return <FlashcardPlayer {...props} cards={activity.content.cards ?? []} />
  if (activity.kind === 'MATCHING')
    return <MatchingPlayer {...props} left={activity.content.left ?? []} right={activity.content.right ?? []} />
  return <QuizPlayer {...props} questions={activity.content.questions ?? []} />
}

// ── Flashcards ────────────────────────────────────────────────────────────

function FlashcardPlayer({ cards, submitting, onSubmit }: PlayerProps & { cards: FlashcardCard[] }) {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [known, setKnown] = useState<Set<string>>(new Set())
  const [rated, setRated] = useState<Set<string>>(new Set())

  if (cards.length === 0)
    return (
      <div className="lp-live-player">
        <Empty description="Chưa có thẻ nào. Em có thể hoàn thành để đi tiếp." />
        <Button type="primary" loading={submitting} onClick={() => onSubmit({ knownCardIds: [] })}>
          Hoàn thành
        </Button>
      </div>
    )

  const card = cards[index]
  const allRated = rated.size === cards.length

  function rate(remembered: boolean) {
    setKnown((current) => {
      const next = new Set(current)
      if (remembered) next.add(card.id)
      else next.delete(card.id)
      return next
    })
    setRated((current) => new Set(current).add(card.id))
    if (index < cards.length - 1) {
      setIndex(index + 1)
      setFlipped(false)
    }
  }

  return (
    <div className="lp-live-player">
      <Progress percent={Math.round((rated.size / cards.length) * 100)} size="small" format={() => `${rated.size}/${cards.length}`} />
      <button
        type="button"
        className={`lp-live-flashcard ${flipped ? 'is-flipped' : ''}`}
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? 'Xem lại mặt trước' : 'Lật thẻ'}
      >
        <span className="lp-live-flashcard-side">{flipped ? 'Mặt sau' : `Thẻ ${index + 1}`}</span>
        <LearningPathRichText text={flipped ? card.back : card.front} className="lp-live-flashcard-text" />
        {flipped && card.example && <span className="lp-live-flashcard-extra">Ví dụ: {card.example}</span>}
        {flipped && card.commonMistake && <span className="lp-live-flashcard-extra is-warn">Lỗi hay gặp: {card.commonMistake}</span>}
        {!flipped && card.hint && <span className="lp-live-flashcard-extra">Gợi ý: {card.hint}</span>}
        {!flipped && <span className="lp-live-muted">Bấm để lật thẻ</span>}
      </button>
      <div className="lp-live-actions">
        <Button disabled={index === 0} onClick={() => { setIndex(index - 1); setFlipped(false) }}>
          Thẻ trước
        </Button>
        <Button disabled={!flipped} onClick={() => rate(false)}>
          Chưa nhớ
        </Button>
        <Button disabled={!flipped} type="primary" ghost onClick={() => rate(true)}>
          Đã nhớ
        </Button>
        <Button type="primary" disabled={!allRated} loading={submitting} onClick={() => onSubmit({ knownCardIds: [...known] })}>
          Hoàn thành ({known.size} thẻ đã nhớ)
        </Button>
      </div>
    </div>
  )
}

// ── Matching ──────────────────────────────────────────────────────────────

function MatchingPlayer({
  left,
  right,
  submitting,
  onSubmit,
}: PlayerProps & { left: MatchingSideItem[]; right: MatchingSideItem[] }) {
  const [pickedLeft, setPickedLeft] = useState<string | null>(null)
  const [matches, setMatches] = useState<Record<string, string>>({})
  const usedRight = useMemo(() => new Set(Object.values(matches)), [matches])
  const pairIndex = useMemo(() => new Map(Object.keys(matches).map((id, i) => [id, i + 1])), [matches])

  if (left.length === 0)
    return (
      <div className="lp-live-player">
        <Empty description="Chưa có cặp nào để nối." />
        <Button type="primary" loading={submitting} onClick={() => onSubmit({ matches: [] })}>
          Hoàn thành
        </Button>
      </div>
    )

  function pickRight(rightId: string) {
    if (!pickedLeft) return
    setMatches((current) => {
      const next = Object.fromEntries(Object.entries(current).filter(([, r]) => r !== rightId))
      next[pickedLeft] = rightId
      return next
    })
    setPickedLeft(null)
  }

  const rightOwner = (rightId: string) => Object.entries(matches).find(([, r]) => r === rightId)?.[0]

  return (
    <div className="lp-live-player">
      <p className="lp-live-muted">Chọn một khái niệm bên trái, rồi chọn nội dung tương ứng bên phải.</p>
      <div className="lp-live-matching">
        <ul>
          {left.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={`lp-live-match-item ${pickedLeft === item.id ? 'is-picked' : ''} ${matches[item.id] ? 'is-matched' : ''}`}
                onClick={() => setPickedLeft(item.id)}
                aria-pressed={pickedLeft === item.id}
              >
                {matches[item.id] && <span className="lp-live-match-badge">{pairIndex.get(item.id)}</span>}
                {item.text}
              </button>
            </li>
          ))}
        </ul>
        <ul>
          {right.map((item) => {
            const owner = rightOwner(item.id)
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`lp-live-match-item ${usedRight.has(item.id) ? 'is-matched' : ''}`}
                  onClick={() => pickRight(item.id)}
                  disabled={!pickedLeft}
                >
                  {owner && <span className="lp-live-match-badge">{pairIndex.get(owner)}</span>}
                  {item.text}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      <div className="lp-live-actions">
        <Button onClick={() => setMatches({})} disabled={Object.keys(matches).length === 0}>
          Nối lại
        </Button>
        <Button
          type="primary"
          loading={submitting}
          disabled={Object.keys(matches).length < left.length}
          onClick={() => onSubmit({ matches: Object.entries(matches).map(([leftId, rightId]) => ({ leftId, rightId })) })}
        >
          Nộp bài
        </Button>
      </div>
    </div>
  )
}

// ── Quiz / checkpoint / tests ────────────────────────────────────────────

function QuizPlayer({ activity, questions, submitting, onSubmit }: PlayerProps & { questions: QuizQuestionView[] }) {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<QuizAnswers>({})
  const [shownHints, setShownHints] = useState<Record<string, number>>({})

  if (questions.length === 0)
    return (
      <div className="lp-live-player">
        <Empty description="Hoạt động này chưa có câu hỏi. Em có thể hoàn thành để đi tiếp." />
        <Button type="primary" loading={submitting} onClick={() => onSubmit({ answers: [] })}>
          Hoàn thành
        </Button>
      </div>
    )

  const question = questions[index]
  const answered = answeredCount(questions, answers)
  const hintCount = shownHints[question.id] ?? 0
  const trueFalse = isTrueFalse(question)

  const setStatement = (optionId: string, value: boolean) =>
    setAnswers((a) => ({ ...a, [question.id]: { statements: { ...a[question.id]?.statements, [optionId]: value } } }))

  return (
    <div className="lp-live-player">
      <div className="lp-live-quiz-top">
        <span className="lp-live-tags">
          <Tag>Câu {index + 1}/{questions.length}</Tag>
          <Tag>{levelLabel[question.level] ?? question.level}</Tag>
        </span>
        <span className="lp-live-muted">Đã trả lời {answered}/{questions.length}</span>
      </div>
      {isFinishedActivity(activity) ? (
        <Alert type="info" showIcon message="Luyện tập · kết quả lần này không thay đổi điểm đã ghi" />
      ) : (
        activity.passThresholdPercent > 0 && (
          <Alert type="info" showIcon message={`Cần đạt ${activity.passThresholdPercent}% · còn ${attemptsLeftOf(activity)} lần làm`} />
        )
      )}

      <div className="lp-live-question">
        <LearningPathRichText text={question.content} />
        {trueFalse ? (
          <ul className="lp-live-statements">
            {question.options.map((option) => (
              <li key={option.id}>
                <LearningPathRichText text={option.content} />
                <Radio.Group
                  optionType="button"
                  size="small"
                  value={answers[question.id]?.statements?.[option.id]}
                  onChange={(e) => setStatement(option.id, e.target.value as boolean)}
                  options={[
                    { label: 'Đúng', value: true },
                    { label: 'Sai', value: false },
                  ]}
                />
              </li>
            ))}
          </ul>
        ) : (
          <Radio.Group
            className="lp-live-choices"
            value={answers[question.id]?.selected?.[0]}
            onChange={(e) => setAnswers((a) => ({ ...a, [question.id]: { selected: [e.target.value as string] } }))}
          >
            {question.options.map((option, i) => (
              <Radio key={option.id} value={option.id} className="lp-live-choice">
                <span className="lp-live-choice-label">{String.fromCharCode(65 + i)}.</span>
                <LearningPathRichText text={option.content} />
              </Radio>
            ))}
          </Radio.Group>
        )}

        {question.hints.length > 0 && (
          <div className="lp-live-hints">
            {question.hints.slice(0, hintCount).map((hint, i) => (
              <p key={i}>
                <BulbOutlined /> {hint}
              </p>
            ))}
            {hintCount < question.hints.length && (
              <Button size="small" icon={<BulbOutlined />} onClick={() => setShownHints((h) => ({ ...h, [question.id]: hintCount + 1 }))}>
                Xem gợi ý {hintCount + 1}
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="lp-live-actions">
        <Button disabled={index === 0} onClick={() => setIndex(index - 1)}>
          Câu trước
        </Button>
        <Button disabled={index === questions.length - 1} onClick={() => setIndex(index + 1)}>
          Câu sau
        </Button>
        <Button type="primary" loading={submitting} disabled={answered < questions.length} onClick={() => onSubmit(buildQuizSubmission(questions, answers))}>
          Nộp bài
        </Button>
      </div>
    </div>
  )
}

// ── Result ────────────────────────────────────────────────────────────────

export function StudentActivityResult({
  activity,
  result,
  onRetry,
  onClose,
}: {
  activity: LearningActivity
  result: SubmitActivityResult
  onRetry: () => void
  onClose: () => void
}) {
  const gated = activity.passThresholdPercent > 0
  const practice = Boolean(result.isPractice)
  const canRetry = result.status === 'AVAILABLE' && !practice
  const correct = result.items.filter((i) => i.correct).length
  const success = !gated || result.passed !== false
  const revealed = result.revealedContent ? { ...activity, content: result.revealedContent } : null

  return (
    <div className="lp-live-player">
      <Result
        status={success && !canRetry ? 'success' : canRetry ? 'warning' : 'info'}
        icon={success && !canRetry ? <CheckCircleFilled /> : <CloseCircleFilled />}
        title={`${kindLabel[activity.kind]}: ${Math.round(result.scorePercent)}%`}
        subTitle={
          practice
            ? `Luyện tập: đúng ${correct}/${result.items.length}. Lần làm lại này không thay đổi kết quả đã ghi.`
            : canRetry
            ? `Chưa đạt ${activity.passThresholdPercent}%. Em còn ${result.attemptsLeft} lần làm.`
            : result.items.length > 0
              ? `Đúng ${correct}/${result.items.length}. ${gated && result.passed === false ? 'Hết lượt làm, em vẫn được đi tiếp.' : 'Đã mở hoạt động tiếp theo.'}`
              : 'Đã hoàn thành.'
        }
      />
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
      {result.pathStatus === 'COMPLETED' && !practice && <Alert type="success" showIcon message="Em đã hoàn thành cả lộ trình. Xem phần kết quả để so sánh trước và sau." />}
      {revealed && activity.kind !== 'FLASHCARD' && (
        <details className="lp-live-reveal">
          <summary>Xem đáp án và lời giải</summary>
          <ActivityContentPreview activity={revealed} />
        </details>
      )}
      <div className="lp-live-actions">
        {(canRetry || practice) && (
          <Button type="primary" onClick={onRetry}>
            Làm lại
          </Button>
        )}
        <Button type={canRetry || practice ? 'default' : 'primary'} onClick={onClose}>
          Về lộ trình
        </Button>
      </div>
    </div>
  )
}
