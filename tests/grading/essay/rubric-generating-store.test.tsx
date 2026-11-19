import { QueryClient } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pendingRubricReviewStore } from '@/features/grading/services/pendingRubricReviewStore'
import { rubricGeneratingStore } from '@/features/grading/services/rubricGeneratingStore'

const getGrading = vi.fn()

vi.mock('@/features/grading/api/teacherGrading.api', () => ({
  teacherGradingApi: { getGrading: (...args: unknown[]) => getGrading(...args) },
}))

describe('rubric generating store', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    pendingRubricReviewStore.resetMemory()
    getGrading.mockReset()
  })
  afterEach(() => {
    rubricGeneratingStore.cancel('a1')
    vi.useRealTimers()
  })

  it('stays running across a remount and hands over to the review once rubrics exist', async () => {
    const client = new QueryClient()
    getGrading.mockResolvedValue({ questions: [{ questionId: 'q1', hasRubric: false }] })
    rubricGeneratingStore.start('A1', ['q1'], client)
    expect(rubricGeneratingStore.get('a1')).toBe(true)

    // Simulate leaving the page: only the persisted job remains and resume re-attaches to it.
    rubricGeneratingStore.resume('a1', client)
    expect(rubricGeneratingStore.get('a1')).toBe(true)

    getGrading.mockResolvedValue({ questions: [{ questionId: 'q1', hasRubric: true }] })
    await vi.advanceTimersByTimeAsync(3000)
    expect(rubricGeneratingStore.get('a1')).toBe(false)
    expect(pendingRubricReviewStore.get('a1')).toEqual({ ids: ['q1'], open: true })
  })

  it('drops an expired job', () => {
    localStorage.setItem('rubric_generating_a1', JSON.stringify({ ids: ['q1'], startedAt: Date.now() - 6 * 60 * 1000 }))
    expect(rubricGeneratingStore.get('a1')).toBe(false)
  })
})
