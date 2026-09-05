import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import type {
  AssignmentQuestion,
  AssignmentQuestionDraft,
  AssignmentQuestionDraftOption,
  UpdateAssignmentQuestionInput,
} from '../../types/assignmentQuestion.types'
import { isAssignmentQuestionValid } from '../../utils/assignmentValidation'
import {
  isAssignmentScoreDistributionValid,
  normalizeAssignmentScores,
  redistributeAssignmentScores,
} from '../../utils/assignmentScoreDistribution'

interface DraftRecord {
  draft: AssignmentQuestionDraft
  baseline: string
  dirty: boolean
  saving: boolean
  error: string | null
}

interface UseAssignmentQuestionDraftsOptions {
  questions: AssignmentQuestion[]
  onDirtyChange: (dirty: boolean) => void
  onSave: (questionId: string, input: UpdateAssignmentQuestionInput) => Promise<AssignmentQuestion>
  onSaveScores: (questions: Array<{ questionId: string; score: number }>) => Promise<unknown>
}

let clientOptionSequence = 0
const optionWithClientKey = (option: AssignmentQuestion['options'][number]): AssignmentQuestionDraftOption => ({
  ...option,
  clientKey: option.optionId || `new-option-${++clientOptionSequence}`,
})

export function assignmentQuestionToDraft(question: AssignmentQuestion): AssignmentQuestionDraft {
  const type = question.type ?? 'MULTIPLE_CHOICE'
  const options = question.options.map(optionWithClientKey)
  const explanation = type === 'ESSAY' ? '' : question.explanation ?? ''
  return {
    ...question,
    type,
    selectionMode: question.selectionMode ?? (options.filter((option) => option.isCorrect).length > 1 ? 'MULTIPLE' : 'SINGLE'),
    score: question.score ?? 0,
    orderIndex: question.orderIndex ?? 0,
    options: type === 'MULTIPLE_CHOICE' ? options : [],
    explanation,
    preservedMcqOptions: type === 'MULTIPLE_CHOICE' ? options : [],
    preservedMcqExplanation: type === 'MULTIPLE_CHOICE' ? explanation : '',
  }
}

export function assignmentDraftToUpdateInput(draft: AssignmentQuestionDraft): UpdateAssignmentQuestionInput {
  return {
    questionType: draft.type === 'MULTIPLE_CHOICE' ? 'MCQ' : 'ESSAY',
    selectionMode: draft.type === 'MULTIPLE_CHOICE' ? draft.selectionMode : undefined,
    orderIndex: draft.orderIndex,
    content: draft.content.trim(),
    score: draft.score,
    options: draft.type === 'MULTIPLE_CHOICE'
      ? draft.options.map((option, index) => ({
        optionId: option.optionId || null,
        content: option.content.trim(),
        label: option.label,
        isCorrect: Boolean(option.isCorrect),
        orderIndex: index + 1,
      }))
      : [],
    explanation: draft.type === 'ESSAY' ? null : draft.explanation.trim() || null,
  }
}

const serializeDraft = (draft: AssignmentQuestionDraft) => JSON.stringify(assignmentDraftToUpdateInput(draft))
const withBaselineScore = (baseline: string, score: number) => JSON.stringify({ ...(JSON.parse(baseline) as UpdateAssignmentQuestionInput), score })
const recordFromQuestion = (question: AssignmentQuestion): DraftRecord => {
  const draft = assignmentQuestionToDraft(question)
  return { draft, baseline: serializeDraft(draft), dirty: false, saving: false, error: null }
}

const recordsFromQuestions = (questions: AssignmentQuestion[]): Record<string, DraftRecord> => {
  const records = Object.fromEntries(questions.map((question) => [question.questionId, recordFromQuestion(question)]))
  const scoreItems = questions.map((question) => ({
    questionId: question.questionId,
    orderIndex: question.orderIndex ?? 0,
    score: question.score ?? 0,
  }))
  if (isAssignmentScoreDistributionValid(scoreItems)) return records

  const normalized = normalizeAssignmentScores(scoreItems)
  if (!normalized) return records
  const normalizedScores = new Map(normalized.map((item) => [item.questionId, item.score]))
  return Object.fromEntries(Object.entries(records).map(([questionId, record]) => {
    const draft = { ...record.draft, score: normalizedScores.get(questionId) ?? record.draft.score }
    return [questionId, { ...record, draft, dirty: serializeDraft(draft) !== record.baseline }]
  }))
}

export function useAssignmentQuestionDrafts({ questions, onDirtyChange, onSave, onSaveScores }: UseAssignmentQuestionDraftsOptions) {
  const [records, setRecords] = useState<Record<string, DraftRecord>>(() => recordsFromQuestions(questions))
  const recordsRef = useRef(records)
  useEffect(() => { recordsRef.current = records }, [records])

  useEffect(() => {
    const incomingRecords = recordsFromQuestions(questions)
    setRecords((current) => Object.fromEntries(questions.map((question) => {
      const existing = current[question.questionId]
      const incoming = incomingRecords[question.questionId]
      if (!existing) return [question.questionId, incoming]
      if (existing.dirty || existing.saving || existing.baseline === incoming.baseline) return [question.questionId, existing]
      return [question.questionId, incoming]
    })))
  }, [questions])

  const drafts = useMemo(() => questions.map((question) => records[question.questionId]?.draft ?? assignmentQuestionToDraft(question)), [questions, records])
  const hasDirty = useMemo(() => Object.values(records).some((record) => record.dirty), [records])
  useEffect(() => onDirtyChange(hasDirty), [hasDirty, onDirtyChange])

  const updateDraft = useCallback((questionId: string, draft: AssignmentQuestionDraft) => {
    setRecords((current) => {
      const record = current[questionId]
      if (!record) return current
      return { ...current, [questionId]: { ...record, draft, dirty: serializeDraft(draft) !== record.baseline, error: null } }
    })
  }, [])

  const updateScore = useCallback((questionId: string, score: number) => {
    setRecords((current) => {
      const redistributed = redistributeAssignmentScores(
        Object.values(current).map((record) => ({ questionId: record.draft.questionId, orderIndex: record.draft.orderIndex, score: record.draft.score })),
        questionId,
        score,
      )
      if (!redistributed) {
        const record = current[questionId]
        return record ? { ...current, [questionId]: { ...record, error: 'Không thể phân bổ điểm cho số câu hỏi hiện tại.' } } : current
      }
      const scores = new Map(redistributed.map((item) => [item.questionId, item.score]))
      return Object.fromEntries(Object.entries(current).map(([id, record]) => {
        const draft = { ...record.draft, score: scores.get(id) ?? record.draft.score }
        return [id, { ...record, draft, dirty: serializeDraft(draft) !== record.baseline, error: null }]
      }))
    })
  }, [])

  const saveScores = useCallback(async (triggerQuestionId?: string) => {
    const current = recordsRef.current
    const changed = Object.values(current).filter((record) => {
      const baseline = JSON.parse(record.baseline) as UpdateAssignmentQuestionInput
      return baseline.score !== record.draft.score
    })
    if (!changed.length) return true
    try {
      await onSaveScores(Object.values(current).map((record) => ({ questionId: record.draft.questionId, score: record.draft.score })))
      const latest = recordsRef.current
      const next = Object.fromEntries(Object.entries(latest).map(([id, record]) => {
        const baseline = withBaselineScore(record.baseline, record.draft.score)
        return [id, { ...record, baseline, dirty: serializeDraft(record.draft) !== baseline, error: null }]
      }))
      recordsRef.current = next
      setRecords(next)
      return true
    } catch (error) {
      const message = getApiErrorMessage(error, 'Không thể lưu phân bổ điểm. Vui lòng thử lại.')
      const targetId = triggerQuestionId ?? changed[0].draft.questionId
      setRecords((latest) => ({ ...latest, [targetId]: { ...latest[targetId], error: message } }))
      return false
    }
  }, [onSaveScores])

  const saveOne = useCallback(async (questionId: string, skipScoreSave = false) => {
    let record = recordsRef.current[questionId]
    if (!record || !record.dirty || record.saving) return true
    const input = assignmentDraftToUpdateInput(record.draft)
    if (!isAssignmentQuestionValid(input)) {
      setRecords((current) => ({ ...current, [questionId]: { ...current[questionId], error: 'Câu hỏi chưa hợp lệ nên chưa thể lưu.' } }))
      return false
    }
    if (!skipScoreSave && !(await saveScores(questionId))) return false
    record = recordsRef.current[questionId]
    if (!record || !record.dirty || record.saving) return true
    const updatedInput = assignmentDraftToUpdateInput(record.draft)
    setRecords((current) => ({ ...current, [questionId]: { ...current[questionId], saving: true, error: null } }))
    try {
      const saved = await onSave(questionId, updatedInput)
      setRecords((current) => {
        const currentRecord = current[questionId]
        const fresh = assignmentQuestionToDraft(saved)
        const merged = saved.type === 'ESSAY'
          ? { ...fresh, preservedMcqOptions: currentRecord.draft.preservedMcqOptions, preservedMcqExplanation: currentRecord.draft.preservedMcqExplanation }
          : fresh
        return { ...current, [questionId]: { draft: merged, baseline: serializeDraft(merged), dirty: false, saving: false, error: null } }
      })
      return true
    } catch (error) {
      setRecords((current) => ({ ...current, [questionId]: { ...current[questionId], saving: false, error: getApiErrorMessage(error, 'Không thể lưu thay đổi câu hỏi.') } }))
      return false
    }
  }, [onSave, saveScores])

  const saveAll = useCallback(async () => {
    const scoreDirtyIds = Object.entries(recordsRef.current).flatMap(([id, record]) => {
      const baseline = JSON.parse(record.baseline) as UpdateAssignmentQuestionInput
      return baseline.score !== record.draft.score ? [id] : []
    })
    if (!(await saveScores())) return { success: false, failedIds: scoreDirtyIds }
    const ids = Object.entries(recordsRef.current).filter(([, record]) => record.dirty).map(([id]) => id)
    if (!ids.length) return { success: true, failedIds: [] as string[] }
    const failedIds: string[] = []
    let cursor = 0
    const worker = async () => {
      while (cursor < ids.length) {
        const id = ids[cursor++]
        if (!(await saveOne(id, true))) failedIds.push(id)
      }
    }
    await Promise.all(Array.from({ length: Math.min(4, ids.length) }, worker))
    return { success: failedIds.length === 0, failedIds }
  }, [saveOne, saveScores])

  return { drafts, records, updateDraft, updateScore, saveOne, saveAll, hasDirty }
}
