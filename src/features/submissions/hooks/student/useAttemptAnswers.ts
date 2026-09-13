import { useCallback, useRef, useState } from 'react'
import type { AttemptAnswer } from '../../types/answer.types'

export interface AnswerDraftState {
  optionId: string | null
  answerText: string | null
  revision: number
  acknowledgedRevision: number
  savedAt: string
}

export function useAttemptAnswers(initialAnswers: AttemptAnswer[] = []) {
  const [drafts, setDrafts] = useState<Map<string, AnswerDraftState>>(() => {
    const map = new Map<string, AnswerDraftState>()
    for (const ans of initialAnswers) {
      map.set(ans.questionId, {
        optionId: ans.optionId,
        answerText: ans.answerText,
        revision: 1,
        acknowledgedRevision: 1,
        savedAt: ans.savedAt,
      })
    }
    return map
  })

  const hydrationClock = useRef(0)
  const changedAt = useRef(new Map<string, number>())
  const captureHydrationVersion = useCallback(() => hydrationClock.current, [])

  const draftsRef = useRef(drafts)
  draftsRef.current = drafts

  const updateDrafts = useCallback(
    (updater: (current: Map<string, AnswerDraftState>) => Map<string, AnswerDraftState>) => {
      const next = updater(draftsRef.current)
      draftsRef.current = next
      setDrafts(next)
      return next
    },
    [],
  )

  const hydrate = useCallback(
    (answers: AttemptAnswer[], requestVersion = hydrationClock.current) => {
      updateDrafts((current) => {
        const updated = new Map(current)
        for (const ans of answers) {
          if ((changedAt.current.get(ans.questionId) ?? 0) > requestVersion) continue
          const existing = updated.get(ans.questionId)
          if (!existing || existing.revision <= existing.acknowledgedRevision) {
            updated.set(ans.questionId, {
              optionId: ans.optionId,
              answerText: ans.answerText,
              revision: existing ? existing.revision : 1,
              acknowledgedRevision: existing ? existing.revision : 1,
              savedAt: ans.savedAt,
            })
          }
        }
        return updated
      })
    },
    [updateDrafts],
  )

  const setAnswer = useCallback(
    (questionId: string, optionId: string | null, answerText: string | null): number => {
      changedAt.current.set(questionId, ++hydrationClock.current)
      const existing = draftsRef.current.get(questionId)
      const nextRevision = (existing?.revision ?? 0) + 1
      updateDrafts((current) => {
        const updated = new Map(current)
        updated.set(questionId, {
          optionId,
          answerText,
          revision: nextRevision,
          acknowledgedRevision: existing?.acknowledgedRevision ?? 0,
          savedAt: new Date().toISOString(),
        })
        return updated
      })
      return nextRevision
    },
    [updateDrafts],
  )

  const acknowledge = useCallback(
    (questionId: string, revision: number) => {
      changedAt.current.set(questionId, ++hydrationClock.current)
      updateDrafts((current) => {
        const existing = current.get(questionId)
        if (!existing || existing.acknowledgedRevision >= revision) return current
        const updated = new Map(current)
        updated.set(questionId, {
          ...existing,
          acknowledgedRevision: Math.max(existing.acknowledgedRevision, revision),
        })
        return updated
      })
    },
    [updateDrafts],
  )

  const reset = useCallback(() => {
    updateDrafts(() => new Map())
  }, [updateDrafts])

  const getAnswersList = useCallback((): AttemptAnswer[] => {
    const list: AttemptAnswer[] = []
    draftsRef.current.forEach((val, key) => {
      if (val.optionId !== null || (val.answerText !== null && val.answerText.trim() !== '')) {
        list.push({
          questionId: key,
          optionId: val.optionId,
          answerText: val.answerText,
          savedAt: val.savedAt,
        })
      }
    })
    return list
  }, [])

  return {
    drafts,
    setAnswer,
    acknowledge,
    hydrate,
    captureHydrationVersion,
    reset,
    getAnswersList,
  }
}
