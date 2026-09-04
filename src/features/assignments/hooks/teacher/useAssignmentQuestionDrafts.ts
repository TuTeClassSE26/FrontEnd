import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import type {
  AssignmentQuestion,
  AssignmentQuestionDraft,
  AssignmentQuestionDraftOption,
  UpdateAssignmentQuestionInput,
} from '../../types/assignmentQuestion.types'
import { isAssignmentQuestionValid } from '../../utils/assignmentValidation'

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
}

let clientOptionSequence = 0
const optionWithClientKey = (option: AssignmentQuestion['options'][number]): AssignmentQuestionDraftOption => ({
  ...option,
  clientKey: option.optionId || `new-option-${++clientOptionSequence}`,
})

export function assignmentQuestionToDraft(question: AssignmentQuestion): AssignmentQuestionDraft {
  const type = question.type ?? 'MULTIPLE_CHOICE'
  const options = question.options.map(optionWithClientKey)
  const explanation = question.explanation ?? ''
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
    preservedEssayExplanation: type === 'ESSAY' ? explanation : '',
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
    explanation: draft.explanation.trim() || null,
  }
}

const serializeDraft = (draft: AssignmentQuestionDraft) => JSON.stringify(assignmentDraftToUpdateInput(draft))
const recordFromQuestion = (question: AssignmentQuestion): DraftRecord => {
  const draft = assignmentQuestionToDraft(question)
  return { draft, baseline: serializeDraft(draft), dirty: false, saving: false, error: null }
}

export function useAssignmentQuestionDrafts({ questions, onDirtyChange, onSave }: UseAssignmentQuestionDraftsOptions) {
  const [records, setRecords] = useState<Record<string, DraftRecord>>(() => Object.fromEntries(questions.map((question) => [question.questionId, recordFromQuestion(question)])))
  const recordsRef = useRef(records)
  useEffect(() => { recordsRef.current = records }, [records])

  useEffect(() => {
    setRecords((current) => Object.fromEntries(questions.map((question) => {
      const existing = current[question.questionId]
      const incoming = recordFromQuestion(question)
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

  const saveOne = useCallback(async (questionId: string) => {
    const record = recordsRef.current[questionId]
    if (!record || !record.dirty || record.saving) return true
    const input = assignmentDraftToUpdateInput(record.draft)
    if (!isAssignmentQuestionValid(input)) {
      setRecords((current) => ({ ...current, [questionId]: { ...current[questionId], error: 'Câu hỏi chưa hợp lệ nên chưa thể lưu.' } }))
      return false
    }
    setRecords((current) => ({ ...current, [questionId]: { ...current[questionId], saving: true, error: null } }))
    try {
      const saved = await onSave(questionId, input)
      setRecords((current) => {
        const currentRecord = current[questionId]
        const fresh = assignmentQuestionToDraft(saved)
        const merged = saved.type === 'ESSAY'
          ? { ...fresh, preservedMcqOptions: currentRecord.draft.preservedMcqOptions, preservedMcqExplanation: currentRecord.draft.preservedMcqExplanation }
          : { ...fresh, preservedEssayExplanation: currentRecord.draft.preservedEssayExplanation }
        return { ...current, [questionId]: { draft: merged, baseline: serializeDraft(merged), dirty: false, saving: false, error: null } }
      })
      return true
    } catch (error) {
      setRecords((current) => ({ ...current, [questionId]: { ...current[questionId], saving: false, error: getApiErrorMessage(error, 'Không thể lưu thay đổi câu hỏi.') } }))
      return false
    }
  }, [onSave])

  const saveAll = useCallback(async () => {
    const ids = Object.entries(recordsRef.current).filter(([, record]) => record.dirty).map(([id]) => id)
    if (!ids.length) return { success: true, failedIds: [] as string[] }
    const failedIds: string[] = []
    let cursor = 0
    const worker = async () => {
      while (cursor < ids.length) {
        const id = ids[cursor++]
        if (!(await saveOne(id))) failedIds.push(id)
      }
    }
    await Promise.all(Array.from({ length: Math.min(4, ids.length) }, worker))
    return { success: failedIds.length === 0, failedIds }
  }, [saveOne])

  return { drafts, records, updateDraft, saveOne, saveAll, hasDirty }
}
