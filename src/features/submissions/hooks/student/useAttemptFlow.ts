import { useCallback, useEffect, useState } from 'react'
import type { StudentAttempt } from '../../types/attempt.types'
import { getRemainingSeconds } from '../../utils/attemptTime'

export function useAttemptFlow(attempt: StudentAttempt | null, questionCount: number, onExpired: () => void) {
  const [currentIndex, setCurrentIndex] = useState(Math.min(attempt?.currentQuestionIndex ?? 0, questionCount - 1))
  const [remainingSeconds, setRemainingSeconds] = useState(() => attempt ? getRemainingSeconds(attempt.expiresAt) : 0)

  useEffect(() => {
    if (!attempt) return
    const update = () => {
      const remaining = getRemainingSeconds(attempt.expiresAt)
      setRemainingSeconds(remaining)
      if (remaining === 0) onExpired()
    }
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [attempt, onExpired])

  const goTo = useCallback((index: number) => setCurrentIndex(Math.max(0, Math.min(questionCount - 1, index))), [questionCount])
  return { currentIndex, remainingSeconds, goTo, previous: () => goTo(currentIndex - 1), next: () => goTo(currentIndex + 1) }
}
