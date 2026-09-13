import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SubmissionMediaDimensions, SubmissionViewMode } from '../types/submissionAnnotation.types'

const MIN_CUSTOM_ZOOM = 25
const MAX_CUSTOM_ZOOM = 200
const GUTTER = 40

interface Options {
  open: boolean
}

export function useDocumentZoom({ open }: Options) {
  const stageElementRef = useRef<HTMLDivElement | null>(null)
  const observerRef = useRef<ResizeObserver | null>(null)
  const [mode, setModeState] = useState<SubmissionViewMode>('fit-width')
  const [customZoom, setCustomZoom] = useState(100)
  const [paper, setPaper] = useState<SubmissionMediaDimensions>({ width: 1120, height: 1600 })
  const [viewport, setViewport] = useState<SubmissionMediaDimensions>({ width: 900, height: 650 })

  const stageRef = useCallback((stage: HTMLDivElement | null) => {
    observerRef.current?.disconnect()
    stageElementRef.current = stage
    if (!stage) return
    const update = () => {
      const width = stage.clientWidth
      const height = stage.clientHeight
      setViewport(current => current.width === width && current.height === height ? current : { width, height })
    }
    update()
    if (typeof ResizeObserver === 'undefined') return
    observerRef.current = new ResizeObserver(update)
    observerRef.current.observe(stage)
  }, [])

  useEffect(() => () => observerRef.current?.disconnect(), [])

  useEffect(() => {
    if (!open) return
    setModeState('fit-width')
    setCustomZoom(100)
  }, [open])

  const scale = useMemo(() => {
    const availableWidth = Math.max(1, viewport.width - GUTTER)
    const availableHeight = Math.max(1, viewport.height - GUTTER)
    if (mode === 'fit-page') return Math.min(availableWidth / paper.width, availableHeight / paper.height)
    if (mode === 'fit-width') return availableWidth / paper.width
    if (mode === 'actual') return 1
    return customZoom / 100
  }, [customZoom, mode, paper.height, paper.width, viewport.height, viewport.width])

  const setMode = useCallback((next: Exclude<SubmissionViewMode, 'custom'>) => setModeState(next), [])
  const adjustZoom = useCallback((delta: number) => {
    setCustomZoom(Math.min(MAX_CUSTOM_ZOOM, Math.max(MIN_CUSTOM_ZOOM, Math.round(scale * 100) + delta)))
    setModeState('custom')
  }, [scale])

  return {
    stageRef,
    mode,
    scale,
    zoomPercent: Math.round(scale * 100),
    setPaperSize: setPaper,
    setMode,
    adjustZoom,
    canZoomOut: scale > MIN_CUSTOM_ZOOM / 100,
    canZoomIn: scale < MAX_CUSTOM_ZOOM / 100,
    paper,
  }
}
