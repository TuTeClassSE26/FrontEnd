import { useEffect, useState } from 'react'
import type { StudentAttempt } from '../../types/attempt.types'
import { writeMockAttempt } from '../../services/mockAttemptStorage'

export type AutosaveStatus = 'saved' | 'saving' | 'error'

export function useAutosaveAnswers(attempt: StudentAttempt | null) {
  const [status, setStatus] = useState<AutosaveStatus>('saved')
  useEffect(() => {
    if (!attempt) return
    setStatus('saving')
    const timer = window.setTimeout(() => {
      try { writeMockAttempt(attempt); setStatus('saved') } catch { setStatus('error') }
    }, 450)
    return () => window.clearTimeout(timer)
  }, [attempt])
  return status
}
