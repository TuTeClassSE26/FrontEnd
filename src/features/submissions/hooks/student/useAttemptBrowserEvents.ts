import { useCallback, useEffect, useRef, useState } from 'react'
import type { ViolationType } from '../../types/antiCheat.types'
import { AttemptIncidentCoordinator } from '../../services/attemptIncidentCoordinator'

export interface UseAttemptBrowserEventsOptions {
  enabled: boolean
  containerRef?: React.RefObject<HTMLElement | null>
  onViolationSignal: (type: ViolationType, incidentId: string) => void
}

export function useAttemptBrowserEvents({
  enabled,
  containerRef,
  onViolationSignal,
}: UseAttemptBrowserEventsOptions) {
  const [isFullscreen, setIsFullscreen] = useState(() =>
    Boolean(typeof document !== 'undefined' && document.fullscreenElement),
  )
  const [fullscreenSupported, setFullscreenSupported] = useState(true)

  const coordinatorRef = useRef(new AttemptIncidentCoordinator(2000))
  const wasFullscreenRef = useRef(false)
  const onSignalRef = useRef(onViolationSignal)

  useEffect(() => {
    onSignalRef.current = onViolationSignal
  }, [onViolationSignal])

  useEffect(() => {
    if (typeof document !== 'undefined') {
      setFullscreenSupported(Boolean(document.documentElement.requestFullscreen))
    }
  }, [])

  const enterFullscreen = useCallback(async () => {
    try {
      if (typeof document !== 'undefined' && document.documentElement.requestFullscreen) {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen()
        }
        setIsFullscreen(true)
        wasFullscreenRef.current = true
        coordinatorRef.current.resetFocusGroup()
      }
    } catch {
      // Fullscreen request rejected or unsupported
    }
  }, [])

  const exitFullscreen = useCallback(async () => {
    try {
      if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
        wasFullscreenRef.current = false
        await document.exitFullscreen()
        setIsFullscreen(false)
      }
    } catch {
      // Ignore
    }
  }, [])

  // Browser Listeners
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return

    const handleVisibilityChange = () => {
      if (document.hidden) {
        const signal = coordinatorRef.current.registerSignal('TAB_SWITCH')
        onSignalRef.current(signal.type, signal.incidentId)
      } else {
        coordinatorRef.current.resetFocusGroup()
      }
    }

    const handleBlur = () => {
      const signal = coordinatorRef.current.registerSignal('WINDOW_BLUR')
      onSignalRef.current(signal.type, signal.incidentId)
    }

    const handleFocus = () => {
      coordinatorRef.current.resetFocusGroup()
    }

    const handleFullscreenChange = () => {
      const isCurrentlyFS = Boolean(document.fullscreenElement)
      setIsFullscreen(isCurrentlyFS)

      if (!isCurrentlyFS && wasFullscreenRef.current) {
        wasFullscreenRef.current = false
        // Transition out of fullscreen
        const signal = coordinatorRef.current.registerSignal('FULLSCREEN_EXIT')
        onSignalRef.current(signal.type, signal.incidentId)
      } else if (isCurrentlyFS) {
        wasFullscreenRef.current = true
        coordinatorRef.current.resetFocusGroup()
      }
    }

    const handleCopy = () => {
      const signal = coordinatorRef.current.registerSignal('COPY_ATTEMPT')
      onSignalRef.current(signal.type, signal.incidentId)
    }

    const handleCut = () => {
      const signal = coordinatorRef.current.registerSignal('CUT_ATTEMPT')
      onSignalRef.current(signal.type, signal.incidentId)
    }

    const handlePaste = () => {
      const signal = coordinatorRef.current.registerSignal('PASTE_ATTEMPT')
      onSignalRef.current(signal.type, signal.incidentId)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
      const isPrintScreen = e.key === 'PrintScreen' || e.code === 'PrintScreen'
      const isMacOrWinScreenshot =
        (e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === '4' || e.key === '3' || e.key === 'S' || e.key === 's')

      if (isPrintScreen || isMacOrWinScreenshot) {
        const signal = coordinatorRef.current.registerSignal('SCREENSHOT_ATTEMPT')
        onSignalRef.current(signal.type, signal.incidentId)
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('blur', handleBlur)
    window.addEventListener('focus', handleFocus)
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    window.addEventListener('keydown', handleKeyDown)

    const elem = containerRef?.current ?? document.body
    elem.addEventListener('copy', handleCopy as EventListener)
    elem.addEventListener('cut', handleCut as EventListener)
    elem.addEventListener('paste', handlePaste as EventListener)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('blur', handleBlur)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      window.removeEventListener('keydown', handleKeyDown)

      elem.removeEventListener('copy', handleCopy as EventListener)
      elem.removeEventListener('cut', handleCut as EventListener)
      elem.removeEventListener('paste', handlePaste as EventListener)
    }
  }, [containerRef, enabled])

  return {
    isFullscreen,
    fullscreenSupported,
    enterFullscreen,
    exitFullscreen,
  }
}
