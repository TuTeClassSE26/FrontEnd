import { useCallback, useEffect, useRef, useState } from 'react'
import type { StudentAttempt } from '../../types/attempt.types'
import { getRemainingSeconds } from '../../utils/attemptTime'

export function useAttemptFlow(attempt: StudentAttempt | null, questionCount: number, onExpired: () => void) {
  const [currentIndex, setCurrentIndex] = useState(Math.max(0, Math.min(attempt?.currentQuestionIndex ?? 0, questionCount - 1)))
  const [remainingSeconds, setRemainingSeconds] = useState(() => attempt ? getRemainingSeconds(attempt.expiresAt) : 0)
  const expiredNotifiedRef = useRef(false)

  useEffect(() => {
    if (!attempt || attempt.status !== 'in_progress' || attempt.sessionStatus === 'SUBMITTED' || attempt.sessionStatus === 'AUTO_SUBMITTED') {
      return
    }
    const update = () => {
      const remaining = getRemainingSeconds(attempt.expiresAt)
      setRemainingSeconds(remaining)
      if (remaining === 0 && !expiredNotifiedRef.current) {
        expiredNotifiedRef.current = true
        onExpired()
      }
    }
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [attempt, onExpired])

  useEffect(() => {
    if (!attempt) return
    expiredNotifiedRef.current = false
    setCurrentIndex(Math.max(0, Math.min(attempt.currentQuestionIndex, questionCount - 1)))
  }, [attempt?.attemptId, questionCount])

  const goTo = useCallback((index: number) => setCurrentIndex(Math.max(0, Math.min(questionCount - 1, index))), [questionCount])
  return { currentIndex, remainingSeconds, goTo, previous: () => goTo(currentIndex - 1), next: () => goTo(currentIndex + 1) }
}
