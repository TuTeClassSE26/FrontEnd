import { useCallback, useEffect, useRef, useState } from 'react'
import type { ViolationType } from '../../types/antiCheat.types'
import { AttemptIncidentCoordinator } from '../../services/attemptIncidentCoordinator'

export interface UseAttemptBrowserEventsOptions {
  sessionKey?: string
  enabled: boolean
  containerRef?: React.RefObject<HTMLElement | null>
  onViolationSignal: (type: ViolationType, incidentId: string) => void
}

export function useAttemptBrowserEvents({
  enabled,
  sessionKey,
  containerRef,
  onViolationSignal,
}: UseAttemptBrowserEventsOptions) {
  const [isFullscreen, setIsFullscreen] = useState(() =>
    Boolean(typeof document !== 'undefined' && document.fullscreenElement),
  )
  const [fullscreenSupported, setFullscreenSupported] = useState(true)

  const [resumeRequired, setResumeRequired] = useState(false)
  const [resumeError, setResumeError] = useState<string | null>(null)
  const picker = useRef(false)
  const returnTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const endFilePicker = useCallback(() => {
    if (!picker.current) return
    picker.current = false
    clearTimeout(returnTimeout.current)
    if (!document.fullscreenElement) setResumeRequired(true)
  }, [])
  const beginFilePicker = useCallback(() => {
    if (!enabled) return
    picker.current = true
    clearTimeout(returnTimeout.current)
  }, [enabled])
  useEffect(() => {
    if (enabled && sessionKey) setResumeRequired(true)
    return () => {
      picker.current = false
      clearTimeout(returnTimeout.current)
    }
  }, [enabled, sessionKey])

  const coordinatorRef = useRef(new AttemptIncidentCoordinator(2000))
  const wasFullscreenRef = useRef(Boolean(document.fullscreenElement))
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
      setResumeError(null)
      if (typeof document !== 'undefined' && document.documentElement.requestFullscreen) {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen()
        }
        setIsFullscreen(true)
        wasFullscreenRef.current = true
        coordinatorRef.current.resetFocusGroup()
      }
      setResumeRequired(false)
    } catch {
      setResumeError('Không thể vào toàn màn hình. Vui lòng bấm Tiếp tục làm bài để thử lại.')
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

    const reportFocus = (type: ViolationType) => {
      if (picker.current) return
      setResumeRequired(true)
      const signal = coordinatorRef.current.registerSignal(type)
      onSignalRef.current(signal.type, signal.incidentId)
    }
    const finishOnReturn = () => {
      if (picker.current) {
        clearTimeout(returnTimeout.current)
        returnTimeout.current = setTimeout(endFilePicker, 300)
      }
      coordinatorRef.current.resetFocusGroup()
    }
    const handleVisibilityChange = () => {
      if (document.hidden) {
        reportFocus('TAB_SWITCH')
      } else {
        finishOnReturn()
      }
    }

    const handleBlur = () => {
      reportFocus('WINDOW_BLUR')
    }

    const handlePageHide = () => reportFocus('TAB_SWITCH')

    const handleFocus = () => {
      finishOnReturn()
    }

    const handleFullscreenChange = () => {
      const isCurrentlyFS = Boolean(document.fullscreenElement)
      setIsFullscreen(isCurrentlyFS)

      if (!isCurrentlyFS && wasFullscreenRef.current) {
        wasFullscreenRef.current = false
        // Transition out of fullscreen
        reportFocus('FULLSCREEN_EXIT')
      } else if (isCurrentlyFS) {
        wasFullscreenRef.current = true
        coordinatorRef.current.resetFocusGroup()
      }
    }

    const handleCopy = (event: Event) => event.preventDefault()

    const handleCut = () => {
      const signal = coordinatorRef.current.registerSignal('CUT_ATTEMPT')
      onSignalRef.current(signal.type, signal.incidentId)
    }

    const handlePaste = (event: Event) => event.preventDefault()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
      const isPrintScreen = e.key === 'PrintScreen' || e.code === 'PrintScreen'
      const isMacOrWinScreenshot =
        e.metaKey && e.shiftKey && (e.key === '4' || e.key === '3' || e.key.toLowerCase() === 's')

      if (isPrintScreen || isMacOrWinScreenshot) {
        const signal = coordinatorRef.current.registerSignal('SCREENSHOT_ATTEMPT')
        onSignalRef.current(signal.type, signal.incidentId)
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('blur', handleBlur)
    window.addEventListener('pagehide', handlePageHide)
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
      window.removeEventListener('pagehide', handlePageHide)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      window.removeEventListener('keydown', handleKeyDown)

      elem.removeEventListener('copy', handleCopy as EventListener)
      elem.removeEventListener('cut', handleCut as EventListener)
      elem.removeEventListener('paste', handlePaste as EventListener)
    }
  }, [containerRef, enabled, endFilePicker])

  return {
    resumeRequired: enabled && resumeRequired,
    resumeError,
    beginFilePicker,
    endFilePicker,
    isFullscreen,
    fullscreenSupported,
    enterFullscreen,
    exitFullscreen,
  }
}
