import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SubmissionMediaDimensions, SubmissionViewMode } from '../types/submissionAnnotation.types'

const MIN_CUSTOM_ZOOM = 25
const MAX_CUSTOM_ZOOM = 200
const VIEWPORT_GUTTER = 40

interface Options {
  open: boolean
  pageKey: string
  columns?: 1 | 2
}

export function useAnnotationViewer({ open, pageKey, columns = 1 }: Options) {
  const stageElementRef = useRef<HTMLDivElement | null>(null)
  const observerRef = useRef<ResizeObserver | null>(null)
  const frameRef = useRef<number | null>(null)
  const [mode, setModeState] = useState<SubmissionViewMode>('fit-page')
  const [customZoom, setCustomZoom] = useState(100)
  const [media, setMedia] = useState<SubmissionMediaDimensions | null>(null)
  const [viewport, setViewport] = useState<SubmissionMediaDimensions>({ width: 900, height: 650 })

  const stageRef = useCallback((stage: HTMLDivElement | null) => {
    observerRef.current?.disconnect()
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    stageElementRef.current = stage
    if (!stage) return

    const update = () => {
      const width = stage.clientWidth
      const height = stage.clientHeight
      setViewport((current) => current.width === width && current.height === height ? current : { width, height })
    }
    update()
    frameRef.current = requestAnimationFrame(update)
    observerRef.current = new ResizeObserver(update)
    observerRef.current.observe(stage)
  }, [])

  useEffect(() => () => {
    observerRef.current?.disconnect()
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
  }, [])

  useEffect(() => {
    if (!open) return
    setModeState('fit-page')
    setCustomZoom(100)
    setMedia(null)
  }, [open, pageKey])

  const scale = useMemo(() => {
    if (!media?.width || !media.height) return mode === 'custom' ? customZoom / 100 : 1
    const gap = columns === 2 ? 16 : 0
    const availableWidth = Math.max(1, (viewport.width - VIEWPORT_GUTTER - gap) / columns)
    const availableHeight = Math.max(1, viewport.height - VIEWPORT_GUTTER)
    if (mode === 'fit-page') return Math.min(availableWidth / media.width, availableHeight / media.height)
    if (mode === 'fit-width') return availableWidth / media.width
    if (mode === 'actual') return 1
    return customZoom / 100
  }, [columns, customZoom, media, mode, viewport])

  useEffect(() => {
    const stage = stageElementRef.current
    if (!stage) return
    stage.scrollLeft = 0
    stage.scrollTop = 0
  }, [mode, pageKey])

  const setMode = useCallback((next: Exclude<SubmissionViewMode, 'custom'>) => setModeState(next), [])
  const adjustZoom = useCallback((delta: number) => {
    setCustomZoom(Math.min(MAX_CUSTOM_ZOOM, Math.max(MIN_CUSTOM_ZOOM, Math.round(scale * 100) + delta)))
    setModeState('custom')
  }, [scale])

  const dimensions = media ?? { width: 1200, height: 1600 }
  return {
    stageRef,
    mode,
    scale,
    zoomPercent: Math.round(scale * 100),
    displayWidth: Math.max(1, Math.round(dimensions.width * scale)),
    displayHeight: Math.max(1, Math.round(dimensions.height * scale)),
    setMedia,
    setMode,
    adjustZoom,
    canZoomOut: scale > MIN_CUSTOM_ZOOM / 100,
    canZoomIn: scale < MAX_CUSTOM_ZOOM / 100,
  }
}
