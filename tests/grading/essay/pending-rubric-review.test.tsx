import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PendingRubricReviewButton } from '@/features/grading/components/teacher/PendingRubricReviewButton'
import { pendingRubricReviewStore } from '@/features/grading/services/pendingRubricReviewStore'

const getGrading = vi.fn()

vi.mock('@/features/grading/api/teacherGrading.api', () => ({
  teacherGradingApi: { getGrading: (...args: unknown[]) => getGrading(...args) },
}))

vi.mock('@/features/grading/api/essayGrading.api', () => ({
  getRubricApi: vi.fn(async () => null),
  saveRubricApi: vi.fn(),
  confirmAndRegradeApi: vi.fn(),
}))

const wrapper = ({ children }: PropsWithChildren) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
)

describe('pending rubric review', () => {
  beforeEach(() => {
    localStorage.clear()
    pendingRubricReviewStore.resetMemory()
    getGrading.mockReset()
    getGrading.mockResolvedValue({
      questions: [
        { questionId: 'q1', questionType: 'ESSAY', content: 'Đề 1', score: 2, options: [], hasRubric: true },
        { questionId: 'q2', questionType: 'ESSAY', content: 'Đề 2', score: 2, options: [], hasRubric: true },
      ],
    })
  })
  afterEach(cleanup)

  it('keeps the unreviewed ids in storage and restores them after a reload', () => {
    pendingRubricReviewStore.set('A1', ['q1', 'q2'], true)
    expect(pendingRubricReviewStore.get('a1')).toEqual({ ids: ['q1', 'q2'], open: true })

    pendingRubricReviewStore.resetMemory()
    expect(pendingRubricReviewStore.get('a1')).toEqual({ ids: ['q1', 'q2'], open: false })

    pendingRubricReviewStore.remove('a1', ['q1'])
    expect(pendingRubricReviewStore.get('a1').ids).toEqual(['q2'])
    pendingRubricReviewStore.clear('a1')
    expect(pendingRubricReviewStore.get('a1').ids).toEqual([])
    expect(localStorage.getItem('pending_rubric_review_a1')).toBeNull()
  })

  it('shows nothing until rubrics await review, then offers a way back into the review', async () => {
    render(<PendingRubricReviewButton assignmentId="a1" onStartGrading={vi.fn()} />, { wrapper })
    expect(screen.queryByRole('button', { name: /Duyệt barem/ })).toBeNull()

    act(() => pendingRubricReviewStore.set('a1', ['q1', 'q2']))
    const button = await screen.findByRole('button', { name: /Duyệt barem \(2\)/ })

    fireEvent.click(button)
    expect(pendingRubricReviewStore.get('a1').open).toBe(true)
    expect(await screen.findByText('Barem AI vừa tạo (2 câu)')).toBeTruthy()
  })

  it('drops ids of questions that no longer exist', async () => {
    pendingRubricReviewStore.set('a1', ['q1', 'deleted'])
    render(<PendingRubricReviewButton assignmentId="a1" onStartGrading={vi.fn()} />, { wrapper })

    expect(await screen.findByRole('button', { name: /Duyệt barem \(1\)/ })).toBeTruthy()
    expect(pendingRubricReviewStore.get('a1').ids).toEqual(['q1'])
  })
})
