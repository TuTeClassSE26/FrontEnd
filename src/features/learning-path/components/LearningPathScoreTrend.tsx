import { useMemo, useState } from 'react'
import type { ScorePoint } from '../data/learningPathProfileInsights'

interface Props {
  points: ScorePoint[]
}

const WIDTH = 440
const HEIGHT = 150
const PAD_X = 34
const TOP = 28
const BOTTOM = 36
const MIN_LABEL_GAP = 42

const fmtScore = (score: number) => score.toFixed(1)
const shortDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`
const dayOf = (iso: string) => Date.parse(`${iso}T00:00:00`)

/** Indexes whose score/date labels fit without overlapping; the latest test is always labelled. */
function labelledIndexes(xs: number[]) {
  const shown: number[] = []
  xs.forEach((x, index) => {
    if (!shown.length || x - xs[shown[shown.length - 1]] >= MIN_LABEL_GAP) shown.push(index)
  })
  const last = xs.length - 1
  if (shown[shown.length - 1] !== last) {
    if (xs[last] - xs[shown[shown.length - 1]] < MIN_LABEL_GAP) shown.pop()
    shown.push(last)
  }
  return new Set(shown)
}

export function LearningPathScoreTrend({ points }: Props) {
  const sorted = useMemo(() => [...points].sort((a, b) => a.date.localeCompare(b.date)), [points])
  const min = sorted[0]?.date ?? ''
  const max = sorted[sorted.length - 1]?.date ?? ''
  const [from, setFrom] = useState(min)
  const [to, setTo] = useState(max)
  const shown = sorted.filter(point => point.date >= from && point.date <= to)
  const changed = from !== min || to !== max

  const changeFrom = (value: string) => {
    if (!value) return
    setFrom(value)
    if (value > to) setTo(value)
  }
  const changeTo = (value: string) => {
    if (!value) return
    setTo(value)
    if (value < from) setFrom(value)
  }

  const first = shown[0]
  const last = shown[shown.length - 1]
  const scores = shown.map(point => point.score)
  const lo = Math.max(0, Math.min(...scores) - 0.5)
  const hi = Math.min(10, Math.max(...scores) + 0.5)
  const span = hi - lo || 1
  const t0 = first ? dayOf(first.date) : 0
  const t1 = last ? dayOf(last.date) : 0
  const xs = shown.map(point =>
    shown.length === 1 ? WIDTH / 2 : PAD_X + ((dayOf(point.date) - t0) / (t1 - t0)) * (WIDTH - PAD_X * 2),
  )
  const ys = shown.map(point => TOP + (1 - (point.score - lo) / span) * (HEIGHT - TOP - BOTTOM))
  const labelled = labelledIndexes(xs)

  return (
    <>
      <div className="lp-pp-label">
        <span>Diễn biến điểm · {shown.length} bài kiểm tra</span>
        {first && last && (
          <b>
            {fmtScore(first.score)} → {fmtScore(last.score)}
          </b>
        )}
      </div>
      <div className="lp-pp-range">
        <label>
          Từ
          <input
            type="date"
            aria-label="Từ ngày"
            min={min}
            max={max}
            value={from}
            onChange={e => changeFrom(e.target.value)}
          />
        </label>
        <label>
          đến
          <input
            type="date"
            aria-label="Đến ngày"
            min={min}
            max={max}
            value={to}
            onChange={e => changeTo(e.target.value)}
          />
        </label>
        {changed && (
          <button
            type="button"
            onClick={() => {
              setFrom(min)
              setTo(max)
            }}
          >
            Xem tất cả
          </button>
        )}
      </div>
      {first && last ? (
        <svg
          className="lp-pp-chart"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={`Điểm từ ${fmtScore(first.score)} ngày ${shortDate(first.date)} đến ${fmtScore(last.score)} ngày ${shortDate(last.date)}`}
        >
          <line
            x1={PAD_X}
            x2={WIDTH - PAD_X}
            y1={HEIGHT - BOTTOM + 8}
            y2={HEIGHT - BOTTOM + 8}
            className="lp-pp-chart-base"
          />
          {shown.length > 1 && (
            <polyline points={xs.map((x, i) => `${x},${ys[i]}`).join(' ')} className="lp-pp-chart-line" />
          )}
          {shown.map((point, index) => {
            const isLast = index === shown.length - 1
            return (
              <g key={point.date}>
                <circle
                  cx={xs[index]}
                  cy={ys[index]}
                  r={isLast ? 5.5 : 4}
                  className={isLast ? 'lp-pp-chart-last' : 'lp-pp-chart-dot'}
                >
                  <title>{`${shortDate(point.date)} · ${fmtScore(point.score)} điểm`}</title>
                </circle>
                {labelled.has(index) && (
                  <>
                    <text
                      x={xs[index]}
                      y={ys[index] - 11}
                      textAnchor="middle"
                      className={isLast ? 'lp-pp-chart-score is-last' : 'lp-pp-chart-score'}
                    >
                      {fmtScore(point.score)}
                    </text>
                    <text x={xs[index]} y={HEIGHT - 8} textAnchor="middle" className="lp-pp-chart-date">
                      {shortDate(point.date)}
                    </text>
                  </>
                )}
              </g>
            )
          })}
        </svg>
      ) : (
        <p className="lp-pp-range-empty">Không có bài kiểm tra trong khoảng này.</p>
      )}
    </>
  )
}
