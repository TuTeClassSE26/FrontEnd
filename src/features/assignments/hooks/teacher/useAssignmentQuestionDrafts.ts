import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { markRubricReconciled } from '@/features/grading'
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

export const ASSIGNMENT_QUESTION_AUTOSAVE_MS = 700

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
  const explanation = question.explanation ?? ''
  return {
    ...question,
    type,
    selectionMode: question.selectionMode ?? (options.filter((option) => option.isCorrect).length > 1 ? 'MULTIPLE' : 'SINGLE'),
    score: question.score ?? 0,
    orderIndex: question.orderIndex ?? 0,
    options: type === 'ESSAY' ? [] : options,
    explanation,
    rubric: question.rubric ?? null,
    preservedMcqOptions: type === 'ESSAY' ? [] : options,
    preservedMcqExplanation: type === 'ESSAY' ? '' : explanation,
    preservedEssayExplanation: type === 'ESSAY' ? explanation : '',
  }
}

export function assignmentDraftToUpdateInput(draft: AssignmentQuestionDraft): UpdateAssignmentQuestionInput {
  const questionType = draft.type === 'ESSAY' ? 'ESSAY' : draft.type === 'TRUE_FALSE' ? 'TRUE_FALSE' : 'MCQ'
  return {
    questionType,
    expectedQuestionVersion: draft.questionVersion,
    expectedSnapshotHash: draft.snapshotHash,
    selectionMode: draft.type === 'MULTIPLE_CHOICE' ? draft.selectionMode : undefined,
    orderIndex: draft.orderIndex,
    content: draft.content.trim(),
    score: draft.score,
    options: draft.type === 'ESSAY' ? [] : draft.type === 'MULTIPLE_CHOICE' || draft.type === 'TRUE_FALSE'
      ? draft.options.map((option, index) => ({
        optionId: option.optionId || null,
        content: option.content.trim(),
        label: option.label,
        isCorrect: Boolean(option.isCorrect),
        orderIndex: index + 1,
      }))
      : [],
    explanation: draft.explanation.trim() || null,
    rubric: draft.rubric ?? null,
    updateTags: true,
    curriculumNodeId: draft.curriculumNodeId ?? null,
    cognitiveLevel: draft.cognitiveLevel ?? null,
    tagConfirmed: draft.tagConfirmed === true,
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

const mergeSavedDraft = (saved: AssignmentQuestion, current: AssignmentQuestionDraft): AssignmentQuestionDraft => {
  const fresh = assignmentQuestionToDraft(saved)
  return {
    ...fresh,
    explanation: fresh.explanation || current.explanation,
    rubric: current.rubric || fresh.rubric || null,
    preservedMcqOptions: current.preservedMcqOptions,
    preservedMcqExplanation: current.preservedMcqExplanation,
    preservedEssayExplanation: current.preservedEssayExplanation || current.explanation,
  }
}

export function useAssignmentQuestionDrafts({ questions, jobId, onDirtyChange, onSave, onSaveScores }: UseAssignmentQuestionDraftsOptions & { jobId?: string }) {
  const localStorageKey = jobId ? `tuteclass_assignment_draft_${jobId}` : null

  const [records, setRecords] = useState<Record<string, DraftRecord>>(() => {
    const initialRecords = recordsFromQuestions(questions)
    if (!localStorageKey || typeof window === 'undefined') return initialRecords

    try {
      const saved = localStorage.getItem(localStorageKey)
      if (!saved) return initialRecords
      const parsed = JSON.parse(saved) as Record<string, DraftRecord>
      
      // Merge saved drafts with incoming questions structure
      return Object.fromEntries(questions.map((q) => {
        const defaultRecord = initialRecords[q.questionId]
        const savedRecord = parsed[q.questionId]
        // A clean cache is an old backend snapshot, not an unsaved teacher edit.
        // Restoring it over a newer HTTP rubric would make stale content dirty
        // and prevent subsequent reconciliation (or autosave it back).
        if (!savedRecord?.draft || !savedRecord.dirty) return [q.questionId, defaultRecord]
        const cachedBaseline = savedRecord.baseline ? JSON.parse(savedRecord.baseline) as UpdateAssignmentQuestionInput : null
        const cachedInput = assignmentDraftToUpdateInput(savedRecord.draft)
        const mergedDraft = {
          ...defaultRecord.draft,
          ...savedRecord.draft,
          score: savedRecord.draft.score ?? defaultRecord.draft.score,
          rubric: cachedBaseline && JSON.stringify(cachedInput.rubric) === JSON.stringify(cachedBaseline.rubric)
            ? defaultRecord.draft.rubric : savedRecord.draft.rubric ?? defaultRecord.draft.rubric,
          explanation: cachedBaseline && cachedInput.explanation === cachedBaseline.explanation
            ? defaultRecord.draft.explanation : savedRecord.draft.explanation ?? defaultRecord.draft.explanation,
        }
        const isDirty = serializeDraft(mergedDraft) !== defaultRecord.baseline
        return [
          q.questionId,
          {
            ...defaultRecord,
            draft: mergedDraft,
            baseline: cachedBaseline ? JSON.stringify({
              ...cachedBaseline,
              rubric: JSON.stringify(cachedInput.rubric) === JSON.stringify(cachedBaseline.rubric)
                ? defaultRecord.draft.rubric : cachedBaseline.rubric,
              explanation: cachedInput.explanation === cachedBaseline.explanation
                ? assignmentDraftToUpdateInput(defaultRecord.draft).explanation : cachedBaseline.explanation,
            }) : defaultRecord.baseline,
            dirty: isDirty,
          },
        ]
      }))
    } catch {
      return initialRecords
    }
  })

  const generationQueuedRef = useRef(new Set<string>())
  const editedAfterQueueRef = useRef(new Set<string>())
  const [backendConflicts, setBackendConflicts] = useState<Record<string, AssignmentQuestion>>({})
  const recordsRef = useRef(records)
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const inflightRef = useRef<Map<string, Promise<boolean>>>(new Map())
  const saveOneRef = useRef<(questionId: string, skipScoreSave?: boolean) => Promise<boolean>>(async () => true)
  useEffect(() => { recordsRef.current = records }, [records])

  // Sync to localStorage whenever records change
  useEffect(() => {
    if (!localStorageKey || typeof window === 'undefined') return
    try {
      localStorage.setItem(localStorageKey, JSON.stringify(records))
    } catch {
      // Ignore quota errors
    }
  }, [localStorageKey, records])

  useEffect(() => {
    const incomingRecords = recordsFromQuestions(questions)
    const conflicts: Record<string, AssignmentQuestion> = {}
    for (const question of questions) {
      const existing = recordsRef.current[question.questionId]
      if (!existing || !(existing.dirty || existing.saving || editedAfterQueueRef.current.has(question.questionId))) continue
      const baseline = JSON.parse(existing.baseline) as UpdateAssignmentQuestionInput
      const localRubricEdited = JSON.stringify(existing.draft.rubric ?? null) !== JSON.stringify(baseline.rubric ?? null)
      if ((localRubricEdited || existing.saving || editedAfterQueueRef.current.has(question.questionId))
        && JSON.stringify(question.rubric ?? null) !== JSON.stringify(baseline.rubric ?? null)) conflicts[question.questionId] = question
    }
    if (Object.keys(conflicts).length) {
      console.info('[Rubric sync] Backend rubric retained as conflict to protect local edits', { questionIds: Object.keys(conflicts) })
      setBackendConflicts(current => ({ ...current, ...conflicts }))
    }
    setRecords((current) => Object.fromEntries(questions.map((question) => {
      const existing = current[question.questionId]
      const incoming = incomingRecords[question.questionId]
      if (!existing) return [question.questionId, incoming]
      if (existing.saving || editedAfterQueueRef.current.has(question.questionId)) return [question.questionId, existing]
      if (existing.dirty) {
        const baseline = JSON.parse(existing.baseline) as UpdateAssignmentQuestionInput
        const local = assignmentDraftToUpdateInput(existing.draft)
        const rubricUnedited = JSON.stringify(local.rubric ?? null) === JSON.stringify(baseline.rubric ?? null)
        const explanationUnedited = local.explanation === baseline.explanation
        const draft = {
          ...existing.draft,
          rubric: rubricUnedited ? incoming.draft.rubric : existing.draft.rubric,
          explanation: explanationUnedited ? incoming.draft.explanation : existing.draft.explanation,
          preservedEssayExplanation: explanationUnedited ? incoming.draft.preservedEssayExplanation : existing.draft.preservedEssayExplanation,
        }
        const nextBaseline = JSON.stringify({ ...baseline,
          rubric: rubricUnedited ? question.rubric ?? null : baseline.rubric,
          explanation: explanationUnedited ? question.explanation?.trim() || null : baseline.explanation,
        })
        if (rubricUnedited) markRubricReconciled(draft.rubric)
        return [question.questionId, { ...existing, draft, baseline: nextBaseline, dirty: serializeDraft(draft) !== nextBaseline }]
      }
      const draft = {
        ...incoming.draft,
        explanation: incoming.draft.explanation || existing.draft.explanation,
        rubric: incoming.draft.rubric || existing.draft.rubric || null,
        preservedMcqOptions: existing.draft.preservedMcqOptions.length >= 2
          ? existing.draft.preservedMcqOptions
          : incoming.draft.preservedMcqOptions,
        preservedMcqExplanation: incoming.draft.preservedMcqExplanation || existing.draft.preservedMcqExplanation,
        preservedEssayExplanation: incoming.draft.preservedEssayExplanation || existing.draft.preservedEssayExplanation,
      }
      const baseline = serializeDraft(draft)
      if (baseline === existing.baseline && serializeDraft(existing.draft) === baseline) return [question.questionId, existing]
      markRubricReconciled(draft.rubric)
      return [question.questionId, { draft, baseline, dirty: false, saving: false, error: null }]
    })))
  }, [questions])

  const drafts = useMemo(() => questions.map((question) => records[question.questionId]?.draft ?? assignmentQuestionToDraft(question)), [questions, records])
  const hasDirty = useMemo(() => Object.values(records).some((record) => record.dirty), [records])
  const isQuestionDirty = useCallback((questionId: string) => Boolean(records[questionId]?.dirty), [records])
  useEffect(() => onDirtyChange(hasDirty), [hasDirty, onDirtyChange])

  const clearTimer = useCallback((questionId: string) => {
    const timer = timersRef.current[questionId]
    if (!timer) return
    clearTimeout(timer)
    delete timersRef.current[questionId]
  }, [])

  const clearAllTimers = useCallback(() => {
    Object.keys(timersRef.current).forEach(clearTimer)
  }, [clearTimer])

  useEffect(() => () => {
    Object.values(timersRef.current).forEach(clearTimeout)
    timersRef.current = {}
  }, [])

  const queueAutosave = useCallback((questionId: string, draft: AssignmentQuestionDraft, baseline: string) => {
    const dirty = serializeDraft(draft) !== baseline
    if (!dirty || !isAssignmentQuestionValid(draft)) {
      clearTimer(questionId)
      return
    }
    clearTimer(questionId)
    timersRef.current[questionId] = setTimeout(() => {
      delete timersRef.current[questionId]
      void saveOneRef.current(questionId)
    }, ASSIGNMENT_QUESTION_AUTOSAVE_MS)
  }, [clearTimer])

  const updateDraft = useCallback((questionId: string, draft: AssignmentQuestionDraft) => {
    const existing = recordsRef.current[questionId]
    if (!existing || serializeDraft(existing.draft) === serializeDraft(draft)) return
    if (generationQueuedRef.current.has(questionId)) editedAfterQueueRef.current.add(questionId)
    setRecords((current) => {
      const record = current[questionId]
      if (!record) return current
      const next = { ...record, draft, dirty: serializeDraft(draft) !== record.baseline, error: null }
      queueAutosave(questionId, draft, record.baseline)
      return { ...current, [questionId]: next }
    })
  }, [queueAutosave])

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
      const next = Object.fromEntries(Object.entries(current).map(([id, record]) => {
        const draft = { ...record.draft, score: scores.get(id) ?? record.draft.score }
        return [id, { ...record, draft, dirty: serializeDraft(draft) !== record.baseline, error: null }]
      }))
      const trigger = next[questionId]
      if (trigger) queueAutosave(questionId, trigger.draft, trigger.baseline)
      return next
    })
  }, [queueAutosave])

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

  const saveOne = useCallback(async (questionId: string, skipScoreSave = false): Promise<boolean> => {
    const pending = inflightRef.current.get(questionId)
    if (pending) {
      const ok = await pending
      const latest = recordsRef.current[questionId]
      if (!latest?.dirty) return ok
    }

    const run = (async () => {
      let record = recordsRef.current[questionId]
      if (!record || !record.dirty) return true
      const input = assignmentDraftToUpdateInput(record.draft)
      if (!isAssignmentQuestionValid(input)) {
        setRecords((current) => ({ ...current, [questionId]: { ...current[questionId], error: 'Câu hỏi chưa hợp lệ nên chưa thể lưu.' } }))
        return false
      }
      if (!skipScoreSave && !(await saveScores(questionId))) return false
      record = recordsRef.current[questionId]
      if (!record || !record.dirty) return true
      const updatedInput = assignmentDraftToUpdateInput(record.draft)
      const savedSerial = JSON.stringify(updatedInput)
      setRecords((current) => ({ ...current, [questionId]: { ...current[questionId], saving: true, error: null } }))
      try {
        const saved = await onSave(questionId, updatedInput)
        const currentRecord = recordsRef.current[questionId]
        const merged = mergeSavedDraft(saved, currentRecord.draft)
        const localSerial = serializeDraft(currentRecord.draft)
        const changedDuringSave = localSerial !== savedSerial
        const nextRecord: DraftRecord = changedDuringSave
          ? {
            ...currentRecord,
            draft: { ...currentRecord.draft, questionVersion: saved.questionVersion, snapshotHash: saved.snapshotHash },
            baseline: serializeDraft(merged),
            dirty: serializeDraft({ ...currentRecord.draft, questionVersion: saved.questionVersion, snapshotHash: saved.snapshotHash }) !== serializeDraft(merged),
            saving: false,
            error: null,
          }
          : { draft: merged, baseline: serializeDraft(merged), dirty: false, saving: false, error: null }
        recordsRef.current = { ...recordsRef.current, [questionId]: nextRecord }
        setRecords(recordsRef.current)
        return true
      } catch (error) {
        setRecords((current) => ({ ...current, [questionId]: { ...current[questionId], saving: false, error: getApiErrorMessage(error, 'Không thể lưu thay đổi câu hỏi.') } }))
        return false
      }
    })()

    inflightRef.current.set(questionId, run)
    let ok = false
    let resave = false
    try {
      ok = await run
      const latest = recordsRef.current[questionId]
      resave = Boolean(latest?.dirty && isAssignmentQuestionValid(latest.draft))
    } finally {
      if (inflightRef.current.get(questionId) === run) inflightRef.current.delete(questionId)
    }
    if (resave) return saveOneRef.current(questionId, skipScoreSave)
    return ok
  }, [onSave, saveScores])

  saveOneRef.current = saveOne

  const flushQuestion = useCallback(async (questionId: string) => {
    clearTimer(questionId)
    return saveOne(questionId)
  }, [clearTimer, saveOne])

  const saveAll = useCallback(async () => {
    clearAllTimers()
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
  }, [clearAllTimers, saveOne, saveScores])

  const markRubricGenerationQueued = useCallback((questionIds: string[]) => {
    generationQueuedRef.current = new Set(questionIds)
    editedAfterQueueRef.current.clear()
    setBackendConflicts({})
  }, [])
  const acceptBackendRubric = useCallback((questionId: string) => {
    const backend = backendConflicts[questionId]
    const existing = recordsRef.current[questionId]
    if (!backend || !existing || existing.saving) return
    clearTimer(questionId)
    generationQueuedRef.current.delete(questionId)
    editedAfterQueueRef.current.delete(questionId)
    const fresh = assignmentQuestionToDraft(backend)
    markRubricReconciled(fresh.rubric)
    const draft = { ...existing.draft, rubric: fresh.rubric, explanation: fresh.explanation, preservedEssayExplanation: fresh.preservedEssayExplanation }
    const baseline = JSON.stringify({ ...JSON.parse(existing.baseline), rubric: fresh.rubric, explanation: fresh.explanation.trim() || null })
    const record = { ...existing, draft, baseline, dirty: serializeDraft(draft) !== baseline, error: null }
    recordsRef.current = { ...recordsRef.current, [questionId]: record }
    setRecords(recordsRef.current)
    setBackendConflicts(current => { const next = { ...current }; delete next[questionId]; return next })
  }, [backendConflicts, clearTimer])

  return { backendConflicts, markRubricGenerationQueued, acceptBackendRubric, drafts, records, updateDraft, updateScore, saveOne, saveAll, flushQuestion, hasDirty, isQuestionDirty }
}
