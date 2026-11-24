import { useMemo, useState } from 'react'
import { ArrowLeftOutlined, CheckCircleFilled, ReloadOutlined } from '@ant-design/icons'
import { Button, Progress, Result } from 'antd'
import type { MatchingSideItem } from '../../types/learningPathApi.types'
import { LearningPathRichText } from './LearningPathRichText'
import '../../pages/learning-path-exam.css'
import '../../pages/learning-path-matching.css'

const PAIR_COLORS = 6

interface MatchingBoardProps {
  title: string
  context?: string
  instructions?: string | null
  left: MatchingSideItem[]
  right: MatchingSideItem[]
  /** Played one round at a time (at most 6 pairs each, see `matchingRounds`); default: one round with everything. */
  rounds?: { left: MatchingSideItem[]; right: MatchingSideItem[] }[]
  /** Is this pair right? Live: asks the API (records nothing). Preview: compares with the known key. */
  check: (leftId: string, rightId: string) => Promise<boolean>
  /** Every left item is matched. `firstTry` = the first right item chosen for each left item (that is what gets graded). */
  onFinish?: (firstTry: Record<string, string>, mistakes: number) => void
  onExit: () => void
  preview?: boolean
  submitting?: boolean
}

/**
 * "Nối câu": tap an item on the left, then its partner on the right (or the other way round). A right pair locks in
 * the same colour on both sides; a wrong one shakes and comes apart so the student tries again. The first choice of
 * each item is what is scored, so guessing until it fits does not give 100%.
 */
export function MatchingBoard({
  title,
  context,
  instructions,
  left,
  right,
  rounds: roundsProp,
  check,
  onFinish,
  onExit,
  preview = false,
  submitting = false,
}: MatchingBoardProps) {
  const [pickedLeft, setPickedLeft] = useState<string | null>(null)
  const [pickedRight, setPickedRight] = useState<string | null>(null)
  const [matched, setMatched] = useState<Record<string, string>>({})
  const [firstTry, setFirstTry] = useState<Record<string, string>>({})
  const [mistakes, setMistakes] = useState(0)
  const [wrong, setWrong] = useState<{ left: string; right: string } | null>(null)
  const [checking, setChecking] = useState(false)
  const [finished, setFinished] = useState(false)
  const [roundIndex, setRoundIndex] = useState(0)

  const rounds = roundsProp?.length ? roundsProp : [{ left, right }]
  const round = rounds[Math.min(roundIndex, rounds.length - 1)]
  const roundDone = round.left.every((l) => matched[l.id])
  const hasNextRound = roundIndex < rounds.length - 1

  const matchedRight = useMemo(() => new Map(Object.entries(matched).map(([l, r]) => [r, l])), [matched])
  const colorOf = useMemo(() => new Map(Object.keys(matched).map((id, i) => [id, i % PAIR_COLORS])), [matched])
  const done = Object.keys(matched).length
  const total = left.length

  async function tryPair(leftId: string, rightId: string) {
    setPickedLeft(null)
    setPickedRight(null)
    const first = firstTry[leftId] ? firstTry : { ...firstTry, [leftId]: rightId }
    setFirstTry(first)
    setChecking(true)
    let ok = false
    try {
      ok = await check(leftId, rightId)
    } catch {
      setChecking(false)
      return
    }
    setChecking(false)
    if (!ok) {
      setMistakes((m) => m + 1)
      setWrong({ left: leftId, right: rightId })
      window.setTimeout(() => setWrong(null), 600)
      return
    }
    const next = { ...matched, [leftId]: rightId }
    setMatched(next)
    if (Object.keys(next).length === total) {
      setFinished(true)
      onFinish?.(first, mistakes)
    }
  }

  function pickLeft(id: string) {
    if (matched[id] || checking) return
    if (pickedRight) void tryPair(id, pickedRight)
    else setPickedLeft((p) => (p === id ? null : id))
  }

  function pickRight(id: string) {
    if (matchedRight.has(id) || checking) return
    if (pickedLeft) void tryPair(pickedLeft, id)
    else setPickedRight((p) => (p === id ? null : id))
  }

  /** Live: the first choices stay (they are what is scored), only the board is cleared. */
  function restart() {
    setMatched({})
    if (preview) {
      setFirstTry({})
      setMistakes(0)
    }
    setPickedLeft(null)
    setPickedRight(null)
    setFinished(false)
    setRoundIndex(0)
  }

  const firstTryRight = Object.keys(firstTry).filter((l) => matched[l] === firstTry[l]).length

  return (
    <div className="lpx lpm">
      <header className="lpx-top">
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={onExit} className="lpx-exit">
          {preview ? 'Đóng' : 'Thoát'}
        </Button>
        <div className="lpx-title">
          <span className="lpx-eyebrow">Nối câu{context ? ` · ${context}` : ''}</span>
          <h2>{title}</h2>
        </div>
        <div className="lpx-clock">
          {rounds.length > 1 && <span className="lpm-round">Lượt {roundIndex + 1}/{rounds.length}</span>}
          <CheckCircleFilled /> {done}/{total}
        </div>
      </header>
      <Progress className="lpx-progress" percent={total ? Math.round((done / total) * 100) : 0} showInfo={false} size="small" />
      {preview && <div className="lpx-preview-ribbon">Bản xem trước của giáo viên · không ghi kết quả</div>}

      <div className="lpm-body">
        {finished ? (
          <Result
            status="success"
            title="Đã nối xong!"
            subTitle={`Đúng ngay lần đầu ${firstTryRight}/${total} cặp${mistakes ? ` · nối nhầm ${mistakes} lần` : ''}.`}
            extra={
              preview
                ? [
                    <Button key="again" icon={<ReloadOutlined />} onClick={restart}>
                      Chơi lại
                    </Button>,
                    <Button key="close" type="primary" onClick={onExit}>
                      Đóng
                    </Button>,
                  ]
                : [
                    <Button key="close" type="primary" loading={submitting} onClick={onExit}>
                      Về lộ trình
                    </Button>,
                  ]
            }
          />
        ) : (
          <>
            <p className="lpm-help">
              {instructions || 'Bấm một ô bên trái, rồi bấm ô tương ứng bên phải.'} Nối đúng thì hai ô đổi cùng màu, nối sai ô sẽ rung để em thử lại.
            </p>
            <div className="lpm-board">
              <ul className="lpm-col" aria-label="Cột trái">
                {round.left.map((item) => {
                  const i = left.findIndex((l) => l.id === item.id)
                  const color = colorOf.get(item.id)
                  const isWrong = wrong?.left === item.id
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`lpm-item${pickedLeft === item.id ? ' is-picked' : ''}${color !== undefined ? ` is-matched lpm-c${color}` : ''}${isWrong ? ' is-wrong' : ''}`}
                        aria-pressed={pickedLeft === item.id}
                        disabled={color !== undefined}
                        onClick={() => pickLeft(item.id)}
                      >
                        <span className="lpm-num">{i + 1}</span>
                        <LearningPathRichText text={item.text} className="lpm-text" />
                      </button>
                    </li>
                  )
                })}
              </ul>
              <ul className="lpm-col" aria-label="Cột phải">
                {round.right.map((item) => {
                  const owner = matchedRight.get(item.id)
                  const color = owner ? colorOf.get(owner) : undefined
                  const isWrong = wrong?.right === item.id
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`lpm-item is-right${pickedRight === item.id ? ' is-picked' : ''}${color !== undefined ? ` is-matched lpm-c${color}` : ''}${isWrong ? ' is-wrong' : ''}`}
                        aria-pressed={pickedRight === item.id}
                        disabled={color !== undefined}
                        onClick={() => pickRight(item.id)}
                      >
                        {owner && <span className="lpm-num">{left.findIndex((l) => l.id === owner) + 1}</span>}
                        <LearningPathRichText text={item.text} className="lpm-text" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
            <div className="lpm-foot">
              <span className="lp-live-muted" aria-live="polite">
                {checking
                  ? 'Đang kiểm tra…'
                  : wrong
                    ? 'Chưa đúng, thử ô khác nhé!'
                    : roundDone && hasNextRound
                      ? `Xong lượt ${roundIndex + 1}! Còn ${total - done} cặp ở lượt sau.`
                      : `Còn ${round.left.filter((l) => !matched[l.id]).length} cặp`}
              </span>
              {roundDone && hasNextRound ? (
                <Button type="primary" onClick={() => setRoundIndex((r) => r + 1)}>
                  Lượt tiếp theo
                </Button>
              ) : (
                <Button icon={<ReloadOutlined />} onClick={restart} disabled={done === 0 || checking}>
                  Nối lại từ đầu
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
