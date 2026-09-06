import { useCallback, useEffect, useRef, useState } from 'react'
import { saveStudentAnswer } from '../../api/studentAttempts.api'

export type AutosaveStatus = 'saved' | 'saving' | 'error'

interface PendingAnswer {
  selectedOptionId: string | null
  answerText: string | null
  version: number
}

export function useAutosaveAnswers(attemptId: string) {
  const [status, setStatus] = useState<AutosaveStatus>('saved')
  const pendingRef = useRef(new Map<string, PendingAnswer>())
  const timersRef = useRef(new Map<string, number>())
  const versionRef = useRef(0)

  const persist = useCallback(async (questionId: string, answer: PendingAnswer) => {
    try {
      await saveStudentAnswer(attemptId, questionId, {
        selectedOptionId: answer.selectedOptionId,
        answerText: answer.answerText,
      })
      if (pendingRef.current.get(questionId)?.version === answer.version) pendingRef.current.delete(questionId)
      setStatus(pendingRef.current.size ? 'saving' : 'saved')
    } catch (error) {
      setStatus('error')
      throw error
    }
  }, [attemptId])

  const queueSave = useCallback((
    questionId: string,
    input: { selectedOptionId: string | null; answerText: string | null },
  ) => {
    const previousTimer = timersRef.current.get(questionId)
    if (previousTimer) window.clearTimeout(previousTimer)
    const answer = { ...input, version: ++versionRef.current }
    pendingRef.current.set(questionId, answer)
    setStatus('saving')
    const timer = window.setTimeout(() => {
      timersRef.current.delete(questionId)
      void persist(questionId, answer).catch(() => undefined)
    }, 500)
    timersRef.current.set(questionId, timer)
  }, [persist])

  const flush = useCallback(async () => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer))
    timersRef.current.clear()
    const pending = [...pendingRef.current.entries()]
    if (!pending.length) return
    setStatus('saving')
    await Promise.all(pending.map(([questionId, answer]) => persist(questionId, answer)))
  }, [persist])

  useEffect(() => () => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer))
    timersRef.current.clear()
  }, [])

  return { status, queueSave, flush }
}
