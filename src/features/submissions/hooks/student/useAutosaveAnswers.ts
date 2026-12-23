import { useCallback, useEffect, useRef, useState } from 'react'
import { saveStudentAnswer } from '../../api/studentAttempts.api'
import { useMutation } from '@tanstack/react-query'

export type AutosaveStatus = 'saved' | 'saving' | 'error'

export interface PendingAnswerItem {
  selectedOptionId: string | null
  answerText: string | null
  revision: number
}

export interface UseAutosaveAnswersOptions {
  onAcknowledge?: (questionId: string, revision: number) => void
}

export function useAutosaveAnswers(attemptId: string, options?: UseAutosaveAnswersOptions) {
  const { mutateAsync: saveAnswer } = useMutation({ mutationFn: (input: Parameters<typeof saveStudentAnswer>) => saveStudentAnswer(...input) })
  const [status, setStatus] = useState<AutosaveStatus>('saved')
  const pendingMapRef = useRef(new Map<string, PendingAnswerItem>())
  const inFlightMapRef = useRef(new Map<string, PendingAnswerItem>())
  const debounceTimersRef = useRef(new Map<string, number>())
  const generationRef = useRef(0)
  const stoppedRef = useRef(false)
  const onAcknowledgeRef = useRef(options?.onAcknowledge)

  useEffect(() => {
    onAcknowledgeRef.current = options?.onAcknowledge
  }, [options?.onAcknowledge])

  // Reset when attemptId changes
  useEffect(() => {
    generationRef.current++
    stoppedRef.current = false
    pendingMapRef.current.clear()
    inFlightMapRef.current.clear()
    debounceTimersRef.current.forEach((t) => window.clearTimeout(t))
    debounceTimersRef.current.clear()
    setStatus('saved')
  }, [attemptId])

  const updateStatus = useCallback(() => {
    if (inFlightMapRef.current.size > 0 || pendingMapRef.current.size > 0) {
      setStatus('saving')
    } else {
      setStatus('saved')
    }
  }, [])

  const processQueueForQuestion = useCallback(
    async (questionId: string) => {
      if (stoppedRef.current) return
      if (inFlightMapRef.current.has(questionId)) return

      const generation = generationRef.current
      const item = pendingMapRef.current.get(questionId)
      if (!item) {
        updateStatus()
        return
      }

      pendingMapRef.current.delete(questionId)
      inFlightMapRef.current.set(questionId, item)
      setStatus('saving')

      try {
        await saveAnswer([attemptId, questionId, {
          selectedOptionId: item.selectedOptionId,
          answerText: item.answerText,
        }])
        if (stoppedRef.current || generation !== generationRef.current) return
        inFlightMapRef.current.delete(questionId)
        onAcknowledgeRef.current?.(questionId, item.revision)
        updateStatus()

        // Check if a newer pending item arrived while in flight
        if (pendingMapRef.current.has(questionId)) {
          void processQueueForQuestion(questionId)
        }
      } catch {
        if (stoppedRef.current || generation !== generationRef.current) return
        inFlightMapRef.current.delete(questionId)
        // Re-queue failed item if no newer pending item exists
        if (!pendingMapRef.current.has(questionId)) {
          pendingMapRef.current.set(questionId, item)
        }
        setStatus('error')
      }
    },
    [attemptId, updateStatus, saveAnswer],
  )

  const queueSave = useCallback(
    (
      questionId: string,
      input: { selectedOptionId: string | null; answerText: string | null },
      revision: number,
      isEssay = false,
    ) => {
      if (stoppedRef.current) return

      const existingTimer = debounceTimersRef.current.get(questionId)
      if (existingTimer) {
        window.clearTimeout(existingTimer)
        debounceTimersRef.current.delete(questionId)
      }

      pendingMapRef.current.set(questionId, {
        selectedOptionId: input.selectedOptionId,
        answerText: input.answerText,
        revision,
      })
      setStatus('saving')

      if (isEssay) {
        const timer = window.setTimeout(() => {
          debounceTimersRef.current.delete(questionId)
          void processQueueForQuestion(questionId)
        }, 500)
        debounceTimersRef.current.set(questionId, timer)
      } else {
        void processQueueForQuestion(questionId)
      }
    },
    [processQueueForQuestion],
  )

  const flush = useCallback(async () => {
    // Clear debounce timers and immediately trigger processing
    debounceTimersRef.current.forEach((t) => window.clearTimeout(t))
    debounceTimersRef.current.clear()

    const questionIds = Array.from(
      new Set([...pendingMapRef.current.keys(), ...inFlightMapRef.current.keys()]),
    )

    // Trigger processing for any pending items not in flight
    for (const qId of questionIds) {
      if (!inFlightMapRef.current.has(qId) && pendingMapRef.current.has(qId)) {
        void processQueueForQuestion(qId)
      }
    }

    // Wait until all in-flight and pending queues clear or fail
    let maxPolls = 100
    while (
      (inFlightMapRef.current.size > 0 || pendingMapRef.current.size > 0) &&
      maxPolls > 0 &&
      !stoppedRef.current
    ) {
      await new Promise((res) => setTimeout(res, 50))
      maxPolls--
    }
    if (stoppedRef.current || inFlightMapRef.current.size > 0 || pendingMapRef.current.size > 0) {
      throw new Error("Answers have not finished saving.")
    }
  }, [processQueueForQuestion])

  const stop = useCallback(() => {
    stoppedRef.current = true
    debounceTimersRef.current.forEach((t) => window.clearTimeout(t))
    debounceTimersRef.current.clear()
    pendingMapRef.current.clear()
    inFlightMapRef.current.clear()
  }, [])

  useEffect(
    () => () => {
      generationRef.current++
      stoppedRef.current = true
      debounceTimersRef.current.forEach((t) => window.clearTimeout(t))
      debounceTimersRef.current.clear()
    },
    [],
  )

  return { status, queueSave, flush, stop }
}
