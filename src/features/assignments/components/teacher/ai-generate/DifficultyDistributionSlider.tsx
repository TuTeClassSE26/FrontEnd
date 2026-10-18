import { Tooltip } from 'antd'
import { useEffect, useMemo, useRef, useState } from 'react'
import './difficulty-distribution-slider.css'

export interface DifficultyDistributionValue {
  easy: number
  medium: number
  hard: number
}

interface DifficultyDistributionSliderProps {
  totalQuestions: number
  value: DifficultyDistributionValue
  onChange: (value: DifficultyDistributionValue) => void
}

type HandleKey = 'easyEnd' | 'mediumEnd'

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function normalizeCounts(easy: number, medium: number, hard: number, total: number) {
  const safeEasy = clamp(easy, 0, total)
  const safeHard = clamp(hard, 0, total - safeEasy)
  return { easy: safeEasy, medium: total - safeEasy - safeHard, hard: safeHard }
}

function countsFromRatios(total: number, ratios: DifficultyDistributionValue) {
  if (total <= 0) return { easy: 0, medium: 0, hard: 0 }
  return normalizeCounts(
    Math.round(ratios.easy * total),
    Math.round(ratios.medium * total),
    Math.round(ratios.hard * total),
    total,
  )
}

function ratiosFromCounts(easy: number, medium: number, hard: number, total: number): DifficultyDistributionValue {
  if (total <= 0) return { easy: 0.2, medium: 0.6, hard: 0.2 }
  return {
    easy: easy / total,
    medium: medium / total,
    hard: hard / total,
  }
}

function formatSegment(count: number, total: number) {
  if (total <= 0) return '0% (0 câu)'
  const percent = Math.round((count / total) * 100)
  return `${percent}% (${count} câu)`
}

function indexFromClientX(track: HTMLDivElement, clientX: number, total: number) {
  const rect = track.getBoundingClientRect()
  const ratio = clamp((clientX - rect.left) / rect.width, 0, 1)
  return Math.round(ratio * total)
}

/** When handles overlap, left drag moves easyEnd; right drag moves mediumEnd. */
function resolveOverlapHandle(deltaX: number, easyEnd: number, total: number): HandleKey {
  if (deltaX < 0) return 'easyEnd'
  if (deltaX > 0) return 'mediumEnd'
  if (easyEnd >= total) return 'easyEnd'
  if (easyEnd <= 0) return 'mediumEnd'
  return 'easyEnd'
}

export function DifficultyDistributionSlider(props: DifficultyDistributionSliderProps) {
  const total = Math.max(0, props.totalQuestions)
  const counts = useMemo(
    () => countsFromRatios(total, props.value),
    [props.value, total],
  )
  const easyEnd = counts.easy
  const mediumEnd = counts.easy + counts.medium
  const overlapping = easyEnd === mediumEnd
  const trackRef = useRef<HTMLDivElement>(null)
  const boundsRef = useRef({ easyEnd, mediumEnd, total })
  const onChangeRef = useRef(props.onChange)
  const dragRef = useRef<{
    startX: number
    handle: HandleKey | null
    overlap: boolean
  } | null>(null)
  const [activeHandle, setActiveHandle] = useState<HandleKey | null>(null)
  const [dragging, setDragging] = useState(false)

  boundsRef.current = { easyEnd, mediumEnd, total }
  onChangeRef.current = props.onChange

  const applyHandle = (index: number, handle: HandleKey) => {
    const { easyEnd: currentEasyEnd, mediumEnd: currentMediumEnd, total: currentTotal } = boundsRef.current
    if (currentTotal <= 0) return

    if (handle === 'easyEnd') {
      const nextEasy = clamp(index, 0, currentMediumEnd)
      onChangeRef.current(ratiosFromCounts(
        nextEasy,
        currentMediumEnd - nextEasy,
        currentTotal - currentMediumEnd,
        currentTotal,
      ))
      return
    }

    const nextMediumEnd = clamp(index, currentEasyEnd, currentTotal)
    onChangeRef.current(ratiosFromCounts(
      currentEasyEnd,
      nextMediumEnd - currentEasyEnd,
      currentTotal - nextMediumEnd,
      currentTotal,
    ))
  }

  const beginDrag = (clientX: number, preferred: HandleKey | 'auto') => {
    const track = trackRef.current
    const { easyEnd: currentEasyEnd, mediumEnd: currentMediumEnd, total: currentTotal } = boundsRef.current
    if (!track || currentTotal <= 0) return
    const overlap = currentEasyEnd === currentMediumEnd
    const nearest = Math.abs(indexFromClientX(track, clientX, currentTotal) - currentEasyEnd)
      <= Math.abs(indexFromClientX(track, clientX, currentTotal) - currentMediumEnd)
      ? 'easyEnd'
      : 'mediumEnd'
    const handle = overlap ? null : (preferred === 'auto' ? nearest : preferred)

    dragRef.current = { startX: clientX, handle, overlap }
    setActiveHandle(handle)
    setDragging(true)
    if (handle) {
      applyHandle(indexFromClientX(track, clientX, currentTotal), handle)
    }
  }

  useEffect(() => {
    if (!dragging) return

    const onMove = (event: PointerEvent) => {
      const drag = dragRef.current
      const track = trackRef.current
      if (!drag || !track) return
      const { easyEnd: currentEasyEnd, mediumEnd: currentMediumEnd, total: currentTotal } = boundsRef.current
      if (currentTotal <= 0) return

      let handle = drag.handle
      if (!handle) {
        const deltaX = event.clientX - drag.startX
        if (Math.abs(deltaX) < 2) return
        handle = resolveOverlapHandle(deltaX, currentEasyEnd, currentTotal)
        drag.handle = handle
        drag.overlap = false
        setActiveHandle(handle)
      } else if (currentEasyEnd === currentMediumEnd) {
        // Flip stuck handle by drag direction while still overlapped.
        if (handle === 'mediumEnd' && event.clientX < drag.startX) {
          handle = 'easyEnd'
          drag.handle = handle
          setActiveHandle(handle)
        } else if (handle === 'easyEnd' && event.clientX > drag.startX) {
          handle = 'mediumEnd'
          drag.handle = handle
          setActiveHandle(handle)
        }
      }

      applyHandle(indexFromClientX(track, event.clientX, currentTotal), handle)
    }

    const onUp = () => {
      dragRef.current = null
      setActiveHandle(null)
      setDragging(false)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [dragging])

  const easyWidth = total > 0 ? (counts.easy / total) * 100 : 0
  const mediumWidth = total > 0 ? (counts.medium / total) * 100 : 0
  const hardWidth = total > 0 ? (counts.hard / total) * 100 : 0
  // When overlapped at 100% easy, easy handle must sit on top so it can be grabbed.
  // When overlapped at 0%, medium handle sits on top so it can open space to the right.
  const easyHandleZ = overlapping && easyEnd >= total ? 4 : overlapping && easyEnd <= 0 ? 2 : 3
  const mediumHandleZ = overlapping && easyEnd <= 0 ? 4 : overlapping && easyEnd >= total ? 2 : 3

  return (
    <div className={`difficulty-slider${total <= 0 ? ' is-disabled' : ''}`}>
      <div
        ref={trackRef}
        className="difficulty-slider__track"
        onPointerDown={(event) => {
          if (total <= 0 || !trackRef.current) return
          beginDrag(event.clientX, 'auto')
        }}
      >
        <Tooltip title={`Nhận biết: ${formatSegment(counts.easy, total)}`}>
          <div className="difficulty-slider__segment is-easy" style={{ width: `${easyWidth}%` }} />
        </Tooltip>
        <Tooltip title={`Thông hiểu: ${formatSegment(counts.medium, total)}`}>
          <div className="difficulty-slider__segment is-medium" style={{ width: `${mediumWidth}%` }} />
        </Tooltip>
        <Tooltip title={`Vận dụng: ${formatSegment(counts.hard, total)}`}>
          <div className="difficulty-slider__segment is-hard" style={{ width: `${hardWidth}%` }} />
        </Tooltip>

        {total > 0 && (
          <>
            <button
              type="button"
              className={`difficulty-slider__handle${activeHandle === 'easyEnd' ? ' is-active' : ''}`}
              style={{ left: `${easyWidth}%`, zIndex: easyHandleZ }}
              aria-label="Ranh giới dễ / trung bình"
              onPointerDown={(event) => {
                event.stopPropagation()
                beginDrag(event.clientX, overlapping ? 'auto' : 'easyEnd')
              }}
            />
            <button
              type="button"
              className={`difficulty-slider__handle${activeHandle === 'mediumEnd' ? ' is-active' : ''}`}
              style={{ left: `${easyWidth + mediumWidth}%`, zIndex: mediumHandleZ }}
              aria-label="Ranh giới trung bình / khó"
              onPointerDown={(event) => {
                event.stopPropagation()
                beginDrag(event.clientX, overlapping ? 'auto' : 'mediumEnd')
              }}
            />
          </>
        )}
      </div>
      <div className="difficulty-slider__meta">
        <span className="is-easy">Nhận biết: {formatSegment(counts.easy, total)}</span>
        <span className="is-medium">Thông hiểu: {formatSegment(counts.medium, total)}</span>
        <span className="is-hard">Vận dụng: {formatSegment(counts.hard, total)}</span>
      </div>
    </div>
  )
}
