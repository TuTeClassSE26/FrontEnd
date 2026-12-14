import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useAssignmentQuestionDrafts } from '@/features/assignments/hooks/teacher/useAssignmentQuestionDrafts'
import { assignmentDraftToUpdateInput, assignmentQuestionToDraft } from '@/features/assignments/utils/assignmentQuestionDraft'
import type { AssignmentQuestion } from '@/features/assignments/types/assignmentQuestion.types'

const question: AssignmentQuestion = {
  questionId: 'q', type: 'ESSAY', content: 'Question', score: 10, orderIndex: 1, options: [], explanation: 'Original answer',
  rubric: { rubricId: 'rubric-local', isOfficial: false, steps: [{ stepNumber: 1, description: 'Original', maxScore: 10 }], totalScore: 10 },
}

describe('rubric batch reconciliation with autosaved teacher edits', () => {
  it('receives a new rubric while preserving a cached unsaved content edit', () => {
    const oldQuestion = { ...question, rubric: null }
    const oldDraft = assignmentQuestionToDraft(oldQuestion)
    localStorage.setItem('tuteclass_assignment_draft_partial-cache', JSON.stringify({ q: {
      draft: { ...oldDraft, content: 'Unsaved teacher content' }, dirty: true,
      baseline: JSON.stringify(assignmentDraftToUpdateInput(oldDraft)),
    } }))
    const options = { jobId: 'partial-cache', questions: [question], onDirtyChange: vi.fn(), onSave: vi.fn(), onSaveScores: vi.fn() }
    const { result } = renderHook(() => useAssignmentQuestionDrafts(options))
    expect(result.current.drafts[0].content).toBe('Unsaved teacher content')
    expect(result.current.drafts[0].rubric?.steps).toHaveLength(1)
    expect(result.current.records.q.dirty).toBe(true)
    expect(result.current.backendConflicts).toEqual({})
  })
  it('does not treat an unchanged editor callback after queueing as a teacher edit', () => {
    const options = { jobId: 'no-op-job', onDirtyChange: vi.fn(), onSave: vi.fn(), onSaveScores: vi.fn() }
    const { result, rerender } = renderHook(({ questions }) => useAssignmentQuestionDrafts({ ...options, questions }), { initialProps: { questions: [question] } })
    act(() => { result.current.markRubricGenerationQueued(['q']) })
    act(() => { result.current.updateDraft('q', { ...result.current.drafts[0] }) })
    const backend = { ...question, rubric: { ...question.rubric!, steps: [{ stepNumber: 1, description: 'New backend step', maxScore: 10 }] } }
    rerender({ questions: [backend] })
    expect(result.current.drafts[0].rubric?.steps[0].description).toBe('New backend step')
    expect(result.current.backendConflicts).toEqual({})
  })
  it('uses the backend rubric instead of a stale clean local cache on reload', () => {
    localStorage.setItem('tuteclass_assignment_draft_cache-job', JSON.stringify({
      q: { draft: { ...question, explanation: 'Old cached answer' }, dirty: false },
    }))
    const options = {
      jobId: 'cache-job', questions: [question], onDirtyChange: vi.fn(),
      onSave: vi.fn(), onSaveScores: vi.fn(),
    }
    const { result } = renderHook(() => useAssignmentQuestionDrafts(options))
    expect(result.current.drafts[0].explanation).toBe('Original answer')
    expect(result.current.records.q.dirty).toBe(false)
  })
  it('keeps edits made after queueing even after autosave clears dirty state, and allows explicit reconciliation', async () => {
    const onSave = vi.fn(async (_id, input) => ({ ...question, ...input, type: 'ESSAY' as const, explanation: input.explanation }))
    const options = { jobId: 'job', onDirtyChange: vi.fn(), onSave, onSaveScores: vi.fn(async () => undefined) }
    const { result, rerender } = renderHook(({ questions }) => useAssignmentQuestionDrafts({ ...options, questions }), { initialProps: { questions: [question] } })
    act(() => { result.current.markRubricGenerationQueued(['q']) })
    act(() => { result.current.updateDraft('q', { ...result.current.drafts[0], explanation: 'Teacher answer', preservedEssayExplanation: 'Teacher answer', rubric: { ...question.rubric!, steps: [{ stepNumber: 1, description: 'Teacher step', maxScore: 10 }] } }) })
    await act(async () => { await result.current.flushQuestion('q') })
    expect(result.current.records.q.dirty).toBe(false)
    const backend = { ...question, explanation: 'AI answer', rubric: { ...question.rubric!, steps: [{ stepNumber: 1, description: 'New AI step', maxScore: 10 }] } }
    rerender({ questions: [backend] })
    expect(result.current.drafts[0].rubric?.steps[0].description).toBe('Teacher step')
    expect(result.current.drafts[0].explanation).toBe('Teacher answer')
    expect(result.current.backendConflicts.q).toBe(backend)
    act(() => { result.current.acceptBackendRubric('q') })
    expect(result.current.drafts[0].rubric?.steps[0].description).toBe('New AI step')
    expect(result.current.drafts[0].explanation).toBe('AI answer')
    expect(result.current.backendConflicts).toEqual({})
  })
})
