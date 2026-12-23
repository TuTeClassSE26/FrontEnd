import axios from 'axios'
import type {
  AssignmentQuestion,
  AssignmentQuestionDraft,
  AssignmentQuestionDraftOption,
  AssignmentQuestionDraftRecord,
  UpdateAssignmentQuestionInput,
} from '../types/assignmentQuestion.types'
import {
  isAssignmentScoreDistributionValid,
  normalizeAssignmentScores,
} from './assignmentScoreDistribution'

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
    expectedContentRevision: draft.contentRevision,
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
    ...(draft.dropFigure ? { dropFigure: true } : {}),
    ...(draft.figureSource ? { figureSource: draft.figureSource } : {}),
  }
}

export const serializeDraft = (draft: AssignmentQuestionDraft) => JSON.stringify(assignmentDraftToUpdateInput(draft))
/** Everything the teacher edits is the same; only versions and one-shot figure intents may differ. */
const sameQuestionContent = (left: UpdateAssignmentQuestionInput, right: UpdateAssignmentQuestionInput) => {
  const core = (input: UpdateAssignmentQuestionInput) => JSON.stringify({
    content: input.content,
    questionType: input.questionType,
    explanation: input.explanation ?? null,
    score: input.score,
    rubric: input.rubric ?? null,
    curriculumNodeId: input.curriculumNodeId ?? null,
    cognitiveLevel: input.cognitiveLevel ?? null,
    options: input.options.map((option) => ({ content: option.content, isCorrect: Boolean(option.isCorrect) })),
  })
  return core(left) === core(right)
}
export const withBaselineScore = (baseline: string, score: number) => JSON.stringify({ ...(JSON.parse(baseline) as UpdateAssignmentQuestionInput), score })
export const recordFromQuestion = (question: AssignmentQuestion): AssignmentQuestionDraftRecord => {
  const draft = assignmentQuestionToDraft(question)
  return { draft, baseline: serializeDraft(draft), dirty: false, saving: false, error: null }
}

export const recordsFromQuestions = (questions: AssignmentQuestion[]): Record<string, AssignmentQuestionDraftRecord> => {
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

export const mergeSavedDraft = (saved: AssignmentQuestion, current: AssignmentQuestionDraft): AssignmentQuestionDraft => {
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

const REVISION_CONFLICT = 'QUESTION_REVISION_CONFLICT'
export const REVISION_CONFLICT_MESSAGE = 'Câu hỏi này vừa được cập nhật ở nơi khác (tab hoặc thiết bị khác). Chỉnh sửa của bạn chưa được lưu để tránh ghi đè.'

/** The revision the server holds now, when a save was rejected because the copy being edited is outdated. */
export function revisionConflictOf(error: unknown): { contentRevision?: string } | null {
  if (!axios.isAxiosError(error) || error.response?.status !== 409) return null
  const data = error.response.data as { code?: string; currentBindings?: { contentRevision?: string } } | undefined
  return data?.code === REVISION_CONFLICT ? { contentRevision: data.currentBindings?.contentRevision } : null
}

/**
 * Merges the browser backup of unsaved edits with the questions the server sent.
 * A clean or already-saved cached copy is dropped; versions always come from the server.
 */
export function restoreCachedRecords(
  questions: AssignmentQuestion[],
  initialRecords: Record<string, AssignmentQuestionDraftRecord>,
  parsed: Record<string, AssignmentQuestionDraftRecord>,
): Record<string, AssignmentQuestionDraftRecord> {
  return Object.fromEntries(questions.map((q) => {
    const defaultRecord = initialRecords[q.questionId]
    const savedRecord = parsed[q.questionId]
    // A clean cache is an old backend snapshot, not an unsaved teacher edit.
    // Restoring it over a newer HTTP rubric would make stale content dirty
    // and prevent subsequent reconciliation (or autosave it back).
    if (!savedRecord?.draft || !savedRecord.dirty) return [q.questionId, defaultRecord]
    // The page was reloaded while this edit was being saved (an applied AI proposal is saved at once) and the
    // save landed: the server already holds it. Restoring it as unsaved would resend it with the revision seen
    // before the save and fail as a conflict.
    if (sameQuestionContent(assignmentDraftToUpdateInput(savedRecord.draft), assignmentDraftToUpdateInput(defaultRecord.draft))) {
      return [q.questionId, defaultRecord]
    }
    const cachedBaseline = savedRecord.baseline ? JSON.parse(savedRecord.baseline) as UpdateAssignmentQuestionInput : null
    const cachedInput = assignmentDraftToUpdateInput(savedRecord.draft)
    const mergedDraft = {
      ...defaultRecord.draft,
      ...savedRecord.draft,
      // The version/hash the server holds now: a cached copy carries the ones seen before the reload,
      // and sending those back would be rejected as a visual conflict on every autosave.
      questionVersion: defaultRecord.draft.questionVersion,
      snapshotHash: defaultRecord.draft.snapshotHash,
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
          expectedQuestionVersion: defaultRecord.draft.questionVersion,
          expectedSnapshotHash: defaultRecord.draft.snapshotHash,
          rubric: JSON.stringify(cachedInput.rubric) === JSON.stringify(cachedBaseline.rubric)
            ? defaultRecord.draft.rubric : cachedBaseline.rubric,
          explanation: cachedInput.explanation === cachedBaseline.explanation
            ? assignmentDraftToUpdateInput(defaultRecord.draft).explanation : cachedBaseline.explanation,
        }) : defaultRecord.baseline,
        dirty: isDirty,
      },
    ]
  }))
}
