import { render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { AssignmentEditorScreen } from '@/features/assignments/components/teacher/editor/AssignmentEditorScreen'
import type { AssignmentReview } from '@/features/assignments/types/assignmentReview.types'
import { QueryBoundary } from '@/shared/components/QueryBoundary'

vi.mock('@/features/assignments/components/teacher/editor/QuestionEditor', () => ({ QuestionEditor: () => null }))
vi.mock('@/features/assignments/components/teacher/editor/StudentQuestionPreview', () => ({
  StudentQuestionPreview: ({ question }: any) => <div>{question.rubric?.steps?.[0]?.description ?? 'No rubric in draft'}</div>,
}))

it('updates the visible draft and batch button when HTTP review receives a rubric', async () => {
  const review = {
    job: { jobId: 'review-update-job', examName: 'Exam', status: 'REVIEW_REQUIRED' },
    questions: [{ questionId: 'q', type: 'ESSAY', content: 'Question', score: 10, orderIndex: 1, options: [], explanation: null, rubric: null }],
    originalFileName: 'exam.pdf', previewPdfUrl: null,
  } as unknown as AssignmentReview
  const props = {
    jobId: review.job.jobId, onDirtyChange: vi.fn(), onRegisterSaveAll: vi.fn(),
    onSave: vi.fn(), onSaveScores: vi.fn(), onRefreshReview: vi.fn(async () => undefined),
  }
  const { rerender } = render(<QueryBoundary><AssignmentEditorScreen {...props} review={review} /></QueryBoundary>)
  expect(screen.getByText('No rubric in draft')).toBeInTheDocument()
  const rubric = {
    rubricId: 'backend-rubric', questionId: 'q', assignmentId: '', isOfficial: false,
    totalScore: 10, finalAnswer: 'Backend final answer',
    steps: [{ stepNumber: 1, description: 'Backend generated step', maxScore: 10 }],
  }
  const updated = { ...review, questions: [{ ...review.questions[0], rubric }] }
  rerender(<QueryBoundary><AssignmentEditorScreen {...props} review={updated} /></QueryBoundary>)
  await waitFor(() => expect(screen.getByText('Backend generated step')).toBeInTheDocument())
  expect(screen.getByRole('button', { name: /Đã tạo Barem \(1\/1\)/ })).toBeInTheDocument()
})
