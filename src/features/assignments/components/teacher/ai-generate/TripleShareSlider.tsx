import { useMemo, useRef, useState } from 'react'
import { largestRemainder } from './allocateLessonMatrix'
import './difficulty-distribution-slider.css'

interface TripleShareSliderProps {
  title: string
  labels: [string, string, string]
  totalQuestions: number
  weights: [number, number, number]
  onChange: (counts: [number, number, number]) => void
}

type HandleKey = 'left' | 'right'

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function indexFromClientX(track: HTMLDivElement, clientX: number, total: number) {
  const rect = track.getBoundingClientRect()
  if (rect.width <= 0 || total <= 0) return 0
  const ratio = clamp((clientX - rect.left) / rect.width, 0, 1)
  return Math.round(ratio * total)
}

function formatSegment(count: number, total: number) {
  if (total <= 0) return '0% (0 câu)'
  const percent = Math.round((count / total) * 100)
  return `${percent}% (${count} câu)`
}

export function TripleShareSlider(props: TripleShareSliderProps) {
  const total = Math.max(0, Math.floor(props.totalQuestions))
  const counts = useMemo(() => {
    const [first, second, third] = largestRemainder(total, props.weights)
    return [first, second, third] as [number, number, number]
  }, [props.weights, total])
  const countsRef = useRef(counts)
  countsRef.current = counts
  const onChangeRef = useRef(props.onChange)
  onChangeRef.current = props.onChange
  const trackRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ handle: HandleKey | 'auto'; startX: number } | null>(null)
  const [activeHandle, setActiveHandle] = useState<HandleKey | null>(null)
  const disabled = total <= 0
  const firstEnd = counts[0]
  const secondEnd = counts[0] + counts[1]
  const overlapping = firstEnd === secondEnd
  const leftWidth = total > 0 ? (counts[0] / total) * 100 : 0
  const middleWidth = total > 0 ? (counts[1] / total) * 100 : 0
  const rightWidth = total > 0 ? (counts[2] / total) * 100 : 0
  const leftZ = overlapping && firstEnd >= total ? 4 : overlapping && firstEnd <= 0 ? 2 : 3
  const rightZ = overlapping && firstEnd <= 0 ? 4 : overlapping && firstEnd >= total ? 2 : 3

  const commit = (handle: HandleKey, index: number) => {
    const [first, second, third] = countsRef.current
    const boundary = first + second
    const totalCount = boundary + third
    const nextFirst = handle === 'left' ? clamp(index, 0, boundary) : first
    const nextBoundary = handle === 'left' ? boundary : clamp(index, first, totalCount)
    const next: [number, number, number] = [nextFirst, nextBoundary - nextFirst, totalCount - nextBoundary]
    if (next[0] === first && next[1] === second && next[2] === third) return
    onChangeRef.current(next)
  }

  const handleFromDrag = (clientX: number): HandleKey | null => {
    const drag = dragRef.current
    if (!drag) return null
    if (drag.handle !== 'auto') return drag.handle
    const delta = clientX - drag.startX
    if (delta === 0) return null
    const resolved: HandleKey = delta < 0 ? 'left' : 'right'
    drag.handle = resolved
    return resolved
  }

  const moveHandle = (handle: HandleKey, delta: number) => {
    const [first, second] = countsRef.current
    const index = handle === 'left' ? first + delta : first + second + delta
    commit(handle, index)
  }

  return (
    <div className={`difficulty-slider${disabled ? ' is-disabled' : ''}`}>
      <span className="difficulty-slider__title">{props.title}</span>
      <div
        ref={trackRef}
        className="difficulty-slider__track"
        onPointerDown={(event) => {
          if (disabled || (event.target as HTMLElement).closest('.difficulty-slider__handle')) return
          const index = indexFromClientX(event.currentTarget, event.clientX, total)
          const nearerLeft = Math.abs(index - firstEnd) <= Math.abs(index - secondEnd)
          commit(nearerLeft ? 'left' : 'right', index)
        }}
      >
        <div className="difficulty-slider__segment is-easy" style={{ width: `${leftWidth}%` }} />
        <div className="difficulty-slider__segment is-medium" style={{ width: `${middleWidth}%` }} />
        <div className="difficulty-slider__segment is-hard" style={{ width: `${rightWidth}%` }} />
        {(['left', 'right'] as const).map((handle) => (
          <button
            key={handle}
            type="button"
            className={`difficulty-slider__handle${activeHandle === handle ? ' is-active' : ''}`}
            style={{ left: `${handle === 'left' ? leftWidth : leftWidth + middleWidth}%`, zIndex: handle === 'left' ? leftZ : rightZ }}
            aria-label={handle === 'left' ? props.labels[0] : props.labels[2]}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={handle === 'left' ? firstEnd : secondEnd}
            disabled={disabled}
            onPointerDown={(event) => {
              event.stopPropagation()
              event.currentTarget.setPointerCapture(event.pointerId)
              dragRef.current = { handle: overlapping ? 'auto' : handle, startX: event.clientX }
              setActiveHandle(handle)
            }}
            onPointerMove={(event) => {
              if (!event.currentTarget.hasPointerCapture(event.pointerId) || !trackRef.current) return
              const resolved = handleFromDrag(event.clientX)
              if (!resolved) return
              setActiveHandle(resolved)
              commit(resolved, indexFromClientX(trackRef.current, event.clientX, total))
            }}
            onPointerUp={() => {
              dragRef.current = null
              setActiveHandle(null)
            }}
            onPointerCancel={() => {
              dragRef.current = null
              setActiveHandle(null)
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft') {
                event.preventDefault()
                moveHandle(handle, -1)
              }
              if (event.key === 'ArrowRight') {
                event.preventDefault()
                moveHandle(handle, 1)
              }
            }}
          />
        ))}
      </div>
      <div className="difficulty-slider__meta">
        <span className="is-easy">{props.labels[0]}: {formatSegment(counts[0], total)}</span>
        <span className="is-medium">{props.labels[1]}: {formatSegment(counts[1], total)}</span>
        <span className="is-hard">{props.labels[2]}: {formatSegment(counts[2], total)}</span>
      </div>
    </div>
  )
}
