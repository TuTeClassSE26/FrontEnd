import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { GAMIFICATION_ASSETS } from '@/shared/components/gamification'
import { StudentGameSwitcher } from './StudentGameSwitcher'
import { BingoRichText } from './bingo/BingoMath'
import type { StudentLearningPathFlow } from '../../hooks/useStudentLearningPath'
import type { MatchingColorThemeKey } from '../../types/studentLearningPath.types'

interface StudentFormulaMatchingViewProps {
  flow: StudentLearningPathFlow
  /** Teacher preview: no top bar (games, progress, stats), only a close button beside the title. */
  preview?: boolean
}

interface MatchingColorPalette {
  key: MatchingColorThemeKey
  bg: string
  border: string
  badgeBg: string
  dotColor: string
  lineColor: string
  rightActiveBg: string
  rightActiveBorder: string
}

const COLOR_PALETTES: Record<MatchingColorThemeKey, MatchingColorPalette> = {
  coral: {
    key: 'coral',
    bg: '#ffe4e6',
    border: '#fda4af',
    badgeBg: '#ef4444',
    dotColor: '#ef4444',
    lineColor: '#f87171',
    rightActiveBg: '#ffe4e6',
    rightActiveBorder: '#fda4af',
  },
  blue: {
    key: 'blue',
    bg: '#e0f2fe',
    border: '#93c5fd',
    badgeBg: '#2563eb',
    dotColor: '#2563eb',
    lineColor: '#2563eb',
    rightActiveBg: '#eff6ff',
    rightActiveBorder: '#93c5fd',
  },
  amber: {
    key: 'amber',
    bg: '#fef3c7',
    border: '#fcd34d',
    badgeBg: '#f59e0b',
    dotColor: '#f59e0b',
    lineColor: '#f59e0b',
    rightActiveBg: '#fffbeb',
    rightActiveBorder: '#fcd34d',
  },
  emerald: {
    key: 'emerald',
    bg: '#d1fae5',
    border: '#6ee7b7',
    badgeBg: '#10b981',
    dotColor: '#10b981',
    lineColor: '#10b981',
    rightActiveBg: '#ecfdf5',
    rightActiveBorder: '#6ee7b7',
  },
  violet: {
    key: 'violet',
    bg: '#ede9fe',
    border: '#c4b5fd',
    badgeBg: '#8b5cf6',
    dotColor: '#8b5cf6',
    lineColor: '#8b5cf6',
    rightActiveBg: '#f5f3ff',
    rightActiveBorder: '#c4b5fd',
  },
  indigo: {
    key: 'indigo',
    bg: '#e0e7ff',
    border: '#a5b4fc',
    badgeBg: '#3b82f6',
    dotColor: '#3b82f6',
    lineColor: '#4f46e5',
    rightActiveBg: '#eef2ff',
    rightActiveBorder: '#a5b4fc',
  },
}

const ALL_COLOR_KEYS: MatchingColorThemeKey[] = [
  'coral',
  'blue',
  'amber',
  'emerald',
  'violet',
  'indigo',
]

interface ComputedLine {
  leftId: string
  rightId: string
  x1: number
  y1: number
  x2: number
  y2: number
  color: string
  status: 'neutral' | 'correct' | 'wrong'
}

interface DragLineState {
  fromSide: 'left' | 'right'
  itemId: string
  startX: number
  startY: number
  currentX: number
  currentY: number
  color: string
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

/** Screen px per layout px of the board: not 1 when the whole stage is shown scaled down (teacher preview). */
const zoomOf = (el: HTMLElement, rect: DOMRect) => (el.offsetWidth ? rect.width / el.offsetWidth : 1)

export function StudentFormulaMatchingView({ flow, preview = false }: StudentFormulaMatchingViewProps) {
  const { state, backToStageDetail, awardCorrectAnswers } = flow
  const exercise = state.matchingExercise
  const pages = exercise.pages
  /** Live mode: right answers of checked pages, from `/check` (the API never sends them up front). */
  const [revealedRight, setRevealedRight] = useState<Record<string, string>>({})
  // In live mode the open task is the matching activity (see useLiveStudentLearningPath.start).
  const liveActivityId = flow.live ? flow.currentTask.id : null
  const correctOf = (item: { id: string; correctRightId: string }) => revealedRight[item.id] ?? item.correctRightId

  const [currentPageIdx, setCurrentPageIdx] = useState<number>(0)
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>('m5')
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null)
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    exercise.initialSeconds || 272,
  )

  // Connections per page: { [pageIndex]: { [leftId]: rightId } }
  const [connectionsByPage, setConnectionsByPage] = useState<
    Record<number, Record<string, string>>
  >(() => {
    const initial: Record<number, Record<string, string>> = {}
    pages.forEach((page, idx) => {
      initial[idx] = { ...page.initialConnections }
    })
    return initial
  })

  // Randomizable color theme assignment per left item id
  const [colorMap, setColorMap] = useState<Record<string, MatchingColorThemeKey>>(() => {
    const map: Record<string, MatchingColorThemeKey> = {}
    pages.forEach((page) => {
      page.leftItems.forEach((item) => {
        map[item.id] = item.defaultColorKey
      })
    })
    return map
  })

  // Checked state per page
  const [checkedByPage, setCheckedByPage] = useState<Record<number, boolean>>({})

  // Refs for measuring connector dot coordinates inside the board
  const boardInnerRef = useRef<HTMLDivElement | null>(null)
  const leftDotRefs = useRef<Record<string, HTMLSpanElement | null>>({})
  const rightDotRefs = useRef<Record<string, HTMLSpanElement | null>>({})
  const [svgSize, setSvgSize] = useState<{ width: number; height: number }>({
    width: 900,
    height: 420,
  })
  const [lines, setLines] = useState<ComputedLine[]>([])
  const [dragLine, setDragLine] = useState<DragLineState | null>(null)

  const currentPage = pages[currentPageIdx] ?? pages[0]
  const currentConnections = connectionsByPage[currentPageIdx] ?? {}
  const isCurrentPageChecked = Boolean(checkedByPage[currentPageIdx])

  // Countdown timer
  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  // Helper to pair a leftId and rightId cleanly
  const connectPair = useCallback(
    (leftId: string, rightId: string) => {
      setConnectionsByPage((prev) => {
        const prevPageMap = prev[currentPageIdx] ?? {}
        const pageMap: Record<string, string> = { ...prevPageMap }
        // If another left item was connected to this rightId, disconnect it
        Object.keys(pageMap).forEach((lKey) => {
          if (pageMap[lKey] === rightId) {
            delete pageMap[lKey]
          }
        })
        pageMap[leftId] = rightId

        // Find the next unconnected left item so the user can keep clicking smoothly
        const nextUnconnected = currentPage.leftItems.find(
          (item) => item.id !== leftId && !pageMap[item.id],
        )
        setSelectedLeftId(nextUnconnected?.id ?? null)
        setSelectedRightId(null)

        return {
          ...prev,
          [currentPageIdx]: pageMap,
        }
      })

      setCheckedByPage((prev) => ({ ...prev, [currentPageIdx]: false }))
    },
    [currentPage.leftItems, currentPageIdx],
  )

  // Measure DOM positions of dots to draw accurate cubic bezier curves
  const recomputeLines = useCallback(() => {
    const boardEl = boardInnerRef.current
    if (!boardEl) return
    const boardRect = boardEl.getBoundingClientRect()
    if (boardRect.width === 0 || boardRect.height === 0) return

    const zoom = zoomOf(boardEl, boardRect)
    setSvgSize({
      width: Math.round(boardRect.width / zoom),
      height: Math.round(boardRect.height / zoom),
    })

    const nextLines: ComputedLine[] = []
    for (const leftItem of currentPage.leftItems) {
      const rightId = currentConnections[leftItem.id]
      if (!rightId) continue

      const leftDotEl = leftDotRefs.current[leftItem.id]
      const rightDotEl = rightDotRefs.current[rightId]
      if (!leftDotEl || !rightDotEl) continue

      const lRect = leftDotEl.getBoundingClientRect()
      const rRect = rightDotEl.getBoundingClientRect()

      const x1 = (lRect.left - boardRect.left + lRect.width / 2) / zoom
      const y1 = (lRect.top - boardRect.top + lRect.height / 2) / zoom
      const x2 = (rRect.left - boardRect.left + rRect.width / 2) / zoom
      const y2 = (rRect.top - boardRect.top + rRect.height / 2) / zoom

      const themeKey = colorMap[leftItem.id] ?? leftItem.defaultColorKey
      const palette = COLOR_PALETTES[themeKey]
      const isCorrect = correctOf(leftItem) === rightId

      let status: 'neutral' | 'correct' | 'wrong' = 'neutral'
      let strokeColor = palette.lineColor
      if (isCurrentPageChecked) {
        status = isCorrect ? 'correct' : 'wrong'
        strokeColor = isCorrect ? '#16a34a' : '#ef4444'
      }

      nextLines.push({
        leftId: leftItem.id,
        rightId,
        x1,
        y1,
        x2,
        y2,
        color: strokeColor,
        status,
      })
    }

    setLines(nextLines)
  }, [currentPage, currentConnections, colorMap, isCurrentPageChecked])

  useLayoutEffect(() => {
    recomputeLines()
    const boardEl = boardInnerRef.current
    let observer: ResizeObserver | null = null
    if (boardEl && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        recomputeLines()
      })
      observer.observe(boardEl)
    }
    const handleResize = () => recomputeLines()
    window.addEventListener('resize', handleResize)
    const rafId = window.requestAnimationFrame(recomputeLines)
    const timerId = window.setTimeout(recomputeLines, 80)
    return () => {
      if (observer) observer.disconnect()
      window.removeEventListener('resize', handleResize)
      window.cancelAnimationFrame(rafId)
      window.clearTimeout(timerId)
    }
  }, [recomputeLines])

  // Global pointer move / up for Drag-to-Connect
  useEffect(() => {
    if (!dragLine) return

    function handlePointerMove(e: PointerEvent) {
      const boardEl = boardInnerRef.current
      if (!boardEl) return
      const rect = boardEl.getBoundingClientRect()
      const zoom = zoomOf(boardEl, rect)
      setDragLine((prev) =>
        prev
          ? {
              ...prev,
              currentX: (e.clientX - rect.left) / zoom,
              currentY: (e.clientY - rect.top) / zoom,
            }
          : null,
      )
    }

    function handlePointerUp(e: PointerEvent) {
      const target = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
      const rightBtn = target?.closest('[data-match-right-id]') as HTMLElement | null
      const leftBtn = target?.closest('[data-match-left-id]') as HTMLElement | null

      if (dragLine?.fromSide === 'left' && rightBtn) {
        const rightId = rightBtn.getAttribute('data-match-right-id')
        if (rightId) {
          connectPair(dragLine.itemId, rightId)
        }
      } else if (dragLine?.fromSide === 'right' && leftBtn) {
        const leftId = leftBtn.getAttribute('data-match-left-id')
        if (leftId) {
          connectPair(leftId, dragLine.itemId)
        }
      }

      setDragLine(null)
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }
  }, [dragLine, connectPair])

  // Start drag from a left item
  function handleStartDragLeft(leftId: string, color: string) {
    const boardEl = boardInnerRef.current
    const dotEl = leftDotRefs.current[leftId]
    if (!boardEl || !dotEl) return
    const boardRect = boardEl.getBoundingClientRect()
    const dotRect = dotEl.getBoundingClientRect()
    const zoom = zoomOf(boardEl, boardRect)
    const startX = (dotRect.left - boardRect.left + dotRect.width / 2) / zoom
    const startY = (dotRect.top - boardRect.top + dotRect.height / 2) / zoom

    setSelectedLeftId(leftId)
    setSelectedRightId(null)
    setDragLine({
      fromSide: 'left',
      itemId: leftId,
      startX,
      startY,
      currentX: startX,
      currentY: startY,
      color,
    })
  }

  // Start drag from a right item
  function handleStartDragRight(rightId: string) {
    const boardEl = boardInnerRef.current
    const dotEl = rightDotRefs.current[rightId]
    if (!boardEl || !dotEl) return
    const boardRect = boardEl.getBoundingClientRect()
    const dotRect = dotEl.getBoundingClientRect()
    const zoom = zoomOf(boardEl, boardRect)
    const startX = (dotRect.left - boardRect.left + dotRect.width / 2) / zoom
    const startY = (dotRect.top - boardRect.top + dotRect.height / 2) / zoom

    setDragLine({
      fromSide: 'right',
      itemId: rightId,
      startX,
      startY,
      currentX: startX,
      currentY: startY,
      color: '#2563eb',
    })
  }

  // Click a formula in Column A
  function handleSelectLeft(leftId: string) {
    if (selectedRightId) {
      connectPair(leftId, selectedRightId)
      return
    }
    setSelectedLeftId(leftId)
    if (isCurrentPageChecked) {
      setCheckedByPage((prev) => ({ ...prev, [currentPageIdx]: false }))
    }
  }

  // Click a description in Column B
  function handleSelectRight(rightId: string) {
    if (selectedLeftId) {
      connectPair(selectedLeftId, rightId)
      return
    }

    // If no left item is explicitly selected, check if there is an unconnected left item
    const firstUnconnected = currentPage.leftItems.find(
      (item) => !currentConnections[item.id],
    )
    if (firstUnconnected) {
      connectPair(firstUnconnected.id, rightId)
      return
    }

    setSelectedRightId((prev) => (prev === rightId ? null : rightId))
  }

  // Reset current page connections & randomize item colors
  function handleResetCurrentPage() {
    const shuffledColors = [...ALL_COLOR_KEYS].sort(() => Math.random() - 0.5)
    setColorMap((prev) => {
      const next = { ...prev }
      currentPage.leftItems.forEach((item, idx) => {
        next[item.id] = shuffledColors[idx % shuffledColors.length]
      })
      return next
    })
    setConnectionsByPage((prev) => ({
      ...prev,
      [currentPageIdx]: {},
    }))
    setCheckedByPage((prev) => ({
      ...prev,
      [currentPageIdx]: false,
    }))
    setSelectedLeftId(currentPage.leftItems[0]?.id ?? null)
    setSelectedRightId(null)
  }

  // Check results for current page
  async function handleCheckResults() {
    let keys: Record<string, string> = {}
    if (flow.live && liveActivityId) {
      try {
        keys = await flow.live.checkMatches(liveActivityId, currentConnections)
      } catch {
        return
      }
      setRevealedRight((prev) => ({ ...prev, ...keys }))
    }
    const rightOf = (item: { id: string; correctRightId: string }) => keys[item.id] ?? correctOf(item)
    const nextChecked = { ...checkedByPage, [currentPageIdx]: true }
    setCheckedByPage(nextChecked)
    awardCorrectAnswers(
      currentPage.leftItems
        .filter((item) => currentConnections[item.id] === rightOf(item))
        .map((item) => `match:${item.id}`),
    )
    // Every page checked → record the attempt with all pairs.
    if (flow.live && liveActivityId && pages.every((_, idx) => nextChecked[idx])) {
      const all = Object.assign({}, ...Object.values({ ...connectionsByPage, [currentPageIdx]: currentConnections })) as Record<string, string>
      void flow.live.submitMatches(liveActivityId, all)
    }
  }

  // Switch page (for > 6 questions)
  function handleSwitchPage(targetPageIdx: number) {
    const bounded = Math.max(0, Math.min(pages.length - 1, targetPageIdx))
    setCurrentPageIdx(bounded)
    const targetPage = pages[bounded]
    const targetConn = connectionsByPage[bounded] ?? {}
    const firstUnconnected = targetPage.leftItems.find((item) => !targetConn[item.id])
    setSelectedLeftId(firstUnconnected?.id ?? targetPage.leftItems[0]?.id ?? null)
    setSelectedRightId(null)
  }

  // Compute overall progress count
  const totalConnectedCount = Object.values(connectionsByPage).reduce(
    (sum, pageConn) => sum + Object.keys(pageConn).length,
    0,
  )
  const progressPercent = Math.min(
    100,
    Math.round((totalConnectedCount / exercise.totalQuestions) * 100),
  )

  // Count correct connections on current page when checked
  const currentCorrectCount = currentPage.leftItems.filter(
    (item) => currentConnections[item.id] === correctOf(item),
  ).length

  return (
    <div
      className="slp-match-stage slp-match-stage--fullscreen"
      role="dialog"
      aria-label="Trò chơi Nối câu"
    >
      {/* Crisp High-Res Balcony Lake Background (Image 3) */}
      <img
        src={GAMIFICATION_ASSETS.flashcardBalconyBg}
        alt=""
        className="slp-match-stage__bg"
      />

      {/* 1. TOP HEADER BAR */}
      {!preview && (
      <header className="slp-match-topbar">
        {/* Top-Left: Back Circle + Topic Pill */}
        <div className="slp-match-topbar__left">
          <button
            type="button"
            className="slp-match-back-btn"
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
            current="matching"
          />
        </div>

        {/* Top-Center: Progress Pill */}
        <div className="slp-match-progress">
          <div className="slp-match-progress__col">
            <span className="slp-match-progress__label">Tiến độ</span>
            <div className="slp-match-progress__bar" aria-hidden="true">
              <div
                className="slp-match-progress__fill"
                style={{ width: `${Math.max(10, progressPercent)}%` }}
              />
            </div>
          </div>
          <strong className="slp-match-progress__count">
            {totalConnectedCount} / {exercise.totalQuestions} câu
          </strong>
        </div>

        {/* Top-Right: Stats Pill + Fullscreen Button */}
        <div className="slp-match-topbar__right">
          <div className="slp-match-stats-pill">
            <div className="slp-match-stat">
              <img
                src={GAMIFICATION_ASSETS.streakFire}
                alt=""
                className="slp-match-stat__img"
                aria-hidden="true"
              />
              <div className="slp-match-stat__meta">
                <strong>{state.streakDays}</strong>
                <span>Chuỗi học</span>
              </div>
            </div>

            <div className="slp-match-stat">
              <span className="slp-match-stat__star" aria-hidden="true">
                <img src="/assets/gamification/xp-star-radial.png" alt="" width="24" height="24" />
              </span>
              <div className="slp-match-stat__meta">
                <strong>{state.xp}</strong>
                <span>Điểm XP</span>
              </div>
            </div>

            <div className="slp-match-stat">
              <img
                src={GAMIFICATION_ASSETS.achievementMedal}
                alt=""
                className="slp-match-stat__img"
                aria-hidden="true"
              />
              <div className="slp-match-stat__meta">
                <strong>{state.completedStagesCount}/{state.totalStagesCount}</strong>
                <span>Huân chương</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="slp-match-fs-btn"
            onClick={backToStageDetail}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Thoát</span>
          </button>
        </div>
      </header>
      )}

      {/* 2. WOODEN TITLE BANNER ("Nối câu") + COUNTDOWN TIMER ("04:32") */}
      <div className="slp-match-banner-row">
        {preview && (
          <button type="button" className="slp-match-close" onClick={backToStageDetail}>
            ← Đóng
          </button>
        )}
        <div className="slp-match-wood-banner">
          <img
            src={GAMIFICATION_ASSETS.matchingTitleBanner}
            alt=""
            className="slp-match-wood-banner__bg"
            aria-hidden="true"
          />
          <div className="slp-match-wood-banner__content">
            <h1 title={exercise.title}>{exercise.title}</h1>
            <p>{exercise.subtitle}</p>
          </div>
        </div>

        <div className="slp-match-timer-pill" aria-label={`Thời gian còn lại ${formatTimer(remainingSeconds)}`}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 1.5" />
            <path d="M9 2h6" />
            <path d="M12 2v3" />
          </svg>
          <strong>{formatTimer(remainingSeconds)}</strong>
        </div>
      </div>

      {/* 3. MAIN WOODEN MATCHING BOARD (Scaled proportionally to fill the stage like Image 4) */}
      <div className="slp-match-board-wrap">
        <div className="slp-match-board">
          {/* Decorative Green Leaf Vines on Corners */}
          <img
            src={GAMIFICATION_ASSETS.matchingLeafCluster}
            alt=""
            className="slp-match-board__leaf slp-match-board__leaf--tl"
            aria-hidden="true"
          />
          <img
            src={GAMIFICATION_ASSETS.matchingLeafCluster}
            alt=""
            className="slp-match-board__leaf slp-match-board__leaf--tr"
            aria-hidden="true"
          />
          <img
            src={GAMIFICATION_ASSETS.matchingLeafCluster}
            alt=""
            className="slp-match-board__leaf slp-match-board__leaf--bl"
            aria-hidden="true"
          />
          <img
            src={GAMIFICATION_ASSETS.matchingLeafCluster}
            alt=""
            className="slp-match-board__leaf slp-match-board__leaf--br"
            aria-hidden="true"
          />

          {/* Two Wooden Column Header Plaques */}
          <div className="slp-match-board__headers">
            <div className="slp-match-col-header">
              <img
                src={GAMIFICATION_ASSETS.matchingLeafCluster}
                alt=""
                className="slp-match-col-header__leaf slp-match-col-header__leaf--left"
                aria-hidden="true"
              />
              <span>Câu hỏi / Công thức</span>
            </div>

            <div className="slp-match-col-header">
              <img
                src={GAMIFICATION_ASSETS.matchingLeafCluster}
                alt=""
                className="slp-match-col-header__leaf slp-match-col-header__leaf--left"
                aria-hidden="true"
              />
              <img
                src={GAMIFICATION_ASSETS.matchingLeafCluster}
                alt=""
                className="slp-match-col-header__leaf slp-match-col-header__leaf--right"
                aria-hidden="true"
              />
              <span>Đáp án / Mô tả</span>
            </div>
          </div>

          {/* Inner Cream Canvas with Column A, SVG Bezier Lines, and Column B */}
          <div className="slp-match-board__inner" ref={boardInnerRef}>
            {/* SVG Overlay for Curved Connection Lines */}
            <svg
              className="slp-match-svg"
              width={svgSize.width}
              height={svgSize.height}
              viewBox={`0 0 ${svgSize.width} ${svgSize.height}`}
              aria-hidden="true"
            >
              {lines.map((line) => {
                const dx = Math.max(54, Math.abs(line.x2 - line.x1) * 0.45)
                const d = `M ${line.x1} ${line.y1} C ${line.x1 + dx} ${line.y1}, ${line.x2 - dx} ${line.y2}, ${line.x2} ${line.y2}`
                return (
                  <g key={`${line.leftId}-${line.rightId}`}>
                    <path
                      d={d}
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.85)"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke={line.color}
                      strokeWidth="3.8"
                      strokeLinecap="round"
                    />
                    <circle
                      cx={line.x1}
                      cy={line.y1}
                      r="6.5"
                      fill={line.color}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <circle
                      cx={line.x2}
                      cy={line.y2}
                      r="6.5"
                      fill={line.color}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                  </g>
                )
              })}

              {/* Live preview curve while dragging */}
              {dragLine && (
                <g>
                  <path
                    d={`M ${dragLine.startX} ${dragLine.startY} C ${
                      dragLine.startX + (dragLine.currentX - dragLine.startX) * 0.45
                    } ${dragLine.startY}, ${
                      dragLine.currentX - (dragLine.currentX - dragLine.startX) * 0.45
                    } ${dragLine.currentY}, ${dragLine.currentX} ${dragLine.currentY}`}
                    fill="none"
                    stroke={dragLine.color}
                    strokeWidth="3.5"
                    strokeDasharray="6 5"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={dragLine.currentX}
                    cy={dragLine.currentY}
                    r="6"
                    fill={dragLine.color}
                  />
                </g>
              )}
            </svg>

            {/* COLUMN A: Formulas */}
            <div className="slp-match-col slp-match-col--left">
              {currentPage.leftItems.map((item) => {
                const themeKey = colorMap[item.id] ?? item.defaultColorKey
                const palette = COLOR_PALETTES[themeKey]
                const isSelected = selectedLeftId === item.id
                const connectedRightId = currentConnections[item.id]
                const isConnected = Boolean(connectedRightId)
                const isCorrect =
                  isCurrentPageChecked &&
                  isConnected &&
                  connectedRightId === correctOf(item)
                const isWrong =
                  isCurrentPageChecked &&
                  isConnected &&
                  connectedRightId !== correctOf(item)

                return (
                  <button
                    key={item.id}
                    type="button"
                    data-match-left-id={item.id}
                    className={[
                      'slp-match-item',
                      'slp-match-item--left',
                      isSelected ? 'slp-match-item--selected' : '',
                      isCorrect ? 'slp-match-item--correct' : '',
                      isWrong ? 'slp-match-item--wrong' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{
                      backgroundColor: isCorrect
                        ? '#dcfce7'
                        : isWrong
                          ? '#fee2e2'
                          : palette.bg,
                      borderColor: isCorrect
                        ? '#22c55e'
                        : isWrong
                          ? '#ef4444'
                          : isSelected
                            ? palette.badgeBg
                            : palette.border,
                    }}
                    onClick={() => handleSelectLeft(item.id)}
                    onPointerDown={() => handleStartDragLeft(item.id, palette.lineColor)}
                  >
                    <span
                      className="slp-match-item__num"
                      style={{ backgroundColor: palette.badgeBg }}
                    >
                      {item.order}
                    </span>

                    <strong className="slp-match-item__formula"><BingoRichText text={item.formula} /></strong>

                    {isCurrentPageChecked && isConnected && (
                      <span
                        className={[
                          'slp-match-item__result-badge',
                          isCorrect
                            ? 'slp-match-item__result-badge--ok'
                            : 'slp-match-item__result-badge--err',
                        ].join(' ')}
                        aria-hidden="true"
                      >
                        {isCorrect ? '✓' : '✕'}
                      </span>
                    )}

                    <span
                      ref={(el) => {
                        leftDotRefs.current[item.id] = el
                      }}
                      className="slp-match-dot slp-match-dot--right"
                      style={{
                        backgroundColor: isCorrect
                          ? '#16a34a'
                          : isWrong
                            ? '#ef4444'
                            : palette.dotColor,
                      }}
                      aria-hidden="true"
                    />
                  </button>
                )
              })}
            </div>

            {/* COLUMN B: Descriptions */}
            <div className="slp-match-col slp-match-col--right">
              {currentPage.rightItems.map((rightItem) => {
                const pairedLeftItem = currentPage.leftItems.find(
                  (lItem) => currentConnections[lItem.id] === rightItem.id,
                )
                const pairedPalette = pairedLeftItem
                  ? COLOR_PALETTES[colorMap[pairedLeftItem.id] ?? pairedLeftItem.defaultColorKey]
                  : null

                const isSelectedRight = selectedRightId === rightItem.id

                const isCorrect =
                  isCurrentPageChecked &&
                  pairedLeftItem &&
                  correctOf(pairedLeftItem) === rightItem.id
                const isWrong =
                  isCurrentPageChecked &&
                  pairedLeftItem &&
                  correctOf(pairedLeftItem) !== rightItem.id

                return (
                  <button
                    key={rightItem.id}
                    type="button"
                    data-match-right-id={rightItem.id}
                    className={[
                      'slp-match-item',
                      'slp-match-item--right',
                      pairedLeftItem ? 'slp-match-item--paired' : '',
                      isSelectedRight ? 'slp-match-item--selected' : '',
                      isCorrect ? 'slp-match-item--correct' : '',
                      isWrong ? 'slp-match-item--wrong' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{
                      backgroundColor: isCorrect
                        ? '#dcfce7'
                        : isWrong
                          ? '#fee2e2'
                          : pairedPalette
                            ? pairedPalette.rightActiveBg
                            : '#ffffff',
                      borderColor: isCorrect
                        ? '#22c55e'
                        : isWrong
                          ? '#ef4444'
                          : isSelectedRight
                            ? '#2563eb'
                            : pairedPalette
                              ? pairedPalette.rightActiveBorder
                              : '#dbe3ee',
                    }}
                    onClick={() => handleSelectRight(rightItem.id)}
                    onPointerDown={() => handleStartDragRight(rightItem.id)}
                  >
                    <span
                      ref={(el) => {
                        rightDotRefs.current[rightItem.id] = el
                      }}
                      className="slp-match-dot slp-match-dot--left"
                      style={{
                        backgroundColor: isCorrect
                          ? '#16a34a'
                          : isWrong
                            ? '#ef4444'
                            : pairedPalette
                              ? pairedPalette.dotColor
                              : '#93c5fd',
                      }}
                      aria-hidden="true"
                    />

                    <strong className="slp-match-item__desc"><BingoRichText text={rightItem.description} /></strong>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4. BOTTOM-LEFT CLEAN TRANSPARENT BOY CHARACTER + SPEECH BUBBLE */}
      <div className="slp-match-hero" aria-hidden="true">
        <div className="slp-match-speech">
          {isCurrentPageChecked ? (
            <>
              <strong>Bạn đã nối đúng</strong>
              <span>
                {currentCorrectCount}/{currentPage.leftItems.length} công thức!
              </span>
            </>
          ) : (
            <>
              <strong>Hãy nối</strong>
              <span>các công thức</span>
              <span>với mô tả đúng nhé!</span>
            </>
          )}
        </div>
        <img
          src={GAMIFICATION_ASSETS.matchingBoyBook}
          alt=""
          className="slp-match-hero__img"
        />
      </div>

      {/* 5. BOTTOM ACTION BAR ("Làm lại" | "Kiểm tra kết quả" | Page Switcher for > 6 questions) */}
      <footer className="slp-match-footer">
        <button
          type="button"
          className="slp-match-retry-btn"
          onClick={handleResetCurrentPage}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 16h5v5" />
          </svg>
          <span>Làm lại</span>
        </button>

        <button
          type="button"
          className="slp-match-check-btn"
          onClick={() => void handleCheckResults()}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>Kiểm tra kết quả</span>
        </button>

        {pages.length > 1 && (
          <div className="slp-match-page-Controls">
            {currentPageIdx > 0 ? (
              <button
                type="button"
                className="slp-match-next-page-btn"
                onClick={() => handleSwitchPage(currentPageIdx - 1)}
              >
                <span>← Câu 1 - 6</span>
              </button>
            ) : (
              <button
                type="button"
                className="slp-match-next-page-btn"
                onClick={() => handleSwitchPage(currentPageIdx + 1)}
              >
                <span>Câu tiếp (7 - 10) →</span>
              </button>
            )}
          </div>
        )}
      </footer>
    </div>
  )
}
