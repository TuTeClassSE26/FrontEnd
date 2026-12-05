import { useMemo, useRef, useState } from 'react'
import { largestRemainder } from './allocateLessonMatrix'
import './difficulty-distribution-slider.css'

interface ShareSliderProps {
  title: string
  /** One label per segment, left to right (2 or more). */
  labels: string[]
  totalQuestions: number
  weights: number[]
  onChange: (counts: number[]) => void
}

/** Colour class of each segment, left to right (easy → hard). */
const SEGMENT_TONES = ['is-easy', 'is-medium', 'is-hard', 'is-veryhard']

function toneOf(index: number, count: number) {
  // Three segments keep their historic colours; four use the full scale.
  if (count === 3) return ['is-easy', 'is-medium', 'is-hard'][index]
  return SEGMENT_TONES[Math.min(index, SEGMENT_TONES.length - 1)]
}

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

/** Running sums: boundaries[i] = questions left of handle i. */
function boundariesOf(counts: number[]) {
  const result: number[] = []
  let sum = 0
  for (let index = 0; index < counts.length - 1; index += 1) {
    sum += counts[index]
    result.push(sum)
  }
  return result
}

/**
 * Splits `totalQuestions` into segments with draggable handles between them (n segments → n − 1 handles).
 * Moving a handle only trades questions between its two neighbours.
 */
export function ShareSlider(props: ShareSliderProps) {
  const total = Math.max(0, Math.floor(props.totalQuestions))
  const segments = props.labels.length
  const counts = useMemo(() => largestRemainder(total, props.weights), [props.weights, total])
  const countsRef = useRef(counts)
  countsRef.current = counts
  const onChangeRef = useRef(props.onChange)
  onChangeRef.current = props.onChange
  const trackRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ handle: number | 'auto'; startX: number } | null>(null)
  const [activeHandle, setActiveHandle] = useState<number | null>(null)
  const disabled = total <= 0
  const boundaries = boundariesOf(counts)
  const widths = counts.map((count) => (total > 0 ? (count / total) * 100 : 0))

  const commit = (handle: number, index: number) => {
    const current = countsRef.current
    const bounds = boundariesOf(current)
    const low = handle === 0 ? 0 : bounds[handle - 1]
    const high = handle === bounds.length - 1 ? current.reduce((sum, count) => sum + count, 0) : bounds[handle + 1]
    const nextBoundary = clamp(index, low, high)
    if (nextBoundary === bounds[handle]) return
    const next = [...current]
    next[handle] = nextBoundary - low
    next[handle + 1] = high - nextBoundary
    onChangeRef.current(next)
  }

  /** Handles stacked on one spot: the drag direction picks which one moves. */
  const stackedWith = (handle: number) => boundaries
    .map((boundary, index) => ({ boundary, index }))
    .filter((item) => item.boundary === boundaries[handle])
    .map((item) => item.index)

  const handleFromDrag = (clientX: number): number | null => {
    const drag = dragRef.current
    if (!drag) return null
    if (drag.handle !== 'auto') return drag.handle
    const delta = clientX - drag.startX
    if (delta === 0) return null
    const stack = stackedWith(0)
    const resolved = delta < 0 ? Math.min(...stack) : Math.max(...stack)
    drag.handle = resolved
    return resolved
  }

  const nearestHandle = (index: number) =>
    boundaries.reduce((best, boundary, handle) =>
      Math.abs(index - boundary) < Math.abs(index - boundaries[best]) ? handle : best, 0)

  return (
    <div className={`difficulty-slider${disabled ? ' is-disabled' : ''}`}>
      <span className="difficulty-slider__title">{props.title}</span>
      <div
        ref={trackRef}
        className="difficulty-slider__track"
        onPointerDown={(event) => {
          if (disabled || (event.target as HTMLElement).closest('.difficulty-slider__handle')) return
          const index = indexFromClientX(event.currentTarget, event.clientX, total)
          commit(nearestHandle(index), index)
        }}
      >
        {counts.map((_, index) => (
          <div key={index} className={`difficulty-slider__segment ${toneOf(index, segments)}${index === segments - 1 ? ' is-last' : ''}`} style={{ width: `${widths[index]}%` }} />
        ))}
        {boundaries.map((boundary, handle) => {
          const left = total > 0 ? (boundary / total) * 100 : 0
          const stacked = stackedWith(handle).length > 1
          return (
            <button
              key={handle}
              type="button"
              className={`difficulty-slider__handle${activeHandle === handle ? ' is-active' : ''}`}
              style={{ left: `${left}%`, zIndex: activeHandle === handle ? 5 : 3 + (boundary >= total ? -handle : handle) }}
              aria-label={`${props.labels[handle]} | ${props.labels[handle + 1]}`}
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={boundary}
              disabled={disabled}
              onPointerDown={(event) => {
                event.stopPropagation()
                event.currentTarget.setPointerCapture(event.pointerId)
                dragRef.current = { handle: stacked ? 'auto' : handle, startX: event.clientX }
                setActiveHandle(handle)
              }}
              onPointerMove={(event) => {
                if (!event.currentTarget.hasPointerCapture(event.pointerId) || !trackRef.current) return
                const resolved = handleFromDrag(event.clientX)
                if (resolved === null) return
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
                if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                  event.preventDefault()
                  commit(handle, boundary + (event.key === 'ArrowLeft' ? -1 : 1))
                }
              }}
            />
          )
        })}
      </div>
      <div className="difficulty-slider__meta" style={{ gridTemplateColumns: `repeat(${segments}, 1fr)` }}>
        {props.labels.map((label, index) => (
          <span key={label} className={toneOf(index, segments)}>
            {label}: {formatSegment(counts[index] ?? 0, total)}
          </span>
        ))}
      </div>
    </div>
  )
}

/** The three-way slider (Dạng câu: TN / DS / TL). */
export function TripleShareSlider(props: {
  title: string
  labels: [string, string, string]
  totalQuestions: number
  weights: [number, number, number]
  onChange: (counts: [number, number, number]) => void
}) {
  return (
    <ShareSlider
      title={props.title}
      labels={props.labels}
      totalQuestions={props.totalQuestions}
      weights={props.weights}
      onChange={(counts) => props.onChange([counts[0], counts[1], counts[2]])}
    />
  )
}
