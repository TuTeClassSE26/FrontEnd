import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ExamImportReview } from '@/features/assignments/components/exam-import/ExamImportReview'
import type { ExamImportReview as ExamImportReviewData } from '@/features/assignments/types/examImport.types'

const review: ExamImportReviewData = {
  job: {
    jobId: 'job-1',
    status: 'REVIEW_REQUIRED',
    progress: 100,
    currentStage: 'VALIDATION',
    examName: 'Đề kiểm tra Toán 9',
    classId: 'class-1',
  },
  className: 'Lớp 9A',
  subjectName: 'Toán',
  gradeLevel: '9',
  originalFileName: 'de-toan.pdf',
  previewPdfUrl: null,
  previewPages: [
    { pageNumber: 1, imageUrl: '/preview-1.png', width: 800, height: 1100 },
    { pageNumber: 2, imageUrl: '/preview-2.png', width: 800, height: 1100 },
  ],
  questions: [
    {
      questionId: 'q-1',
      type: 'MULTIPLE_CHOICE',
      content: 'Phương trình có nghiệm là:',
      score: 2,
      orderIndex: 1,
      options: [
        { optionId: 'a', content: 'Đáp án A', isCorrect: true },
        { optionId: 'b', content: 'Đáp án B', isCorrect: false },
      ],
      confidence: 70,
      source: { pageNumber: 1, bbox: { x: 0.1, y: 0.2, width: 0.7, height: 0.25 } },
    },
    {
      questionId: 'q-2',
      type: 'ESSAY',
      content: 'Giải và biện luận phương trình.',
      score: 4,
      orderIndex: 2,
      options: [],
      answerGuide: 'Trình bày đủ các trường hợp.',
      confidence: 92,
      source: { pageNumber: 2, bbox: { x: 0.08, y: 0.15, width: 0.8, height: 0.3 } },
    },
  ],
  reviewIssues: [
    { issueId: 'issue-1', questionId: 'q-1', severity: 'WARNING', message: 'Độ tin cậy thấp, cần kiểm tra công thức.' },
    { issueId: 'issue-2', questionId: 'q-2', severity: 'INFO', message: 'Kiểm tra lại hướng dẫn chấm tự luận.' },
  ],
}

const renderReview = () => render(
  <ExamImportReview
    review={review}
    status="REVIEW_REQUIRED"
    isSaving={false}
    isVerifying={false}
    isPublishing={false}
    onBack={vi.fn()}
    onSave={vi.fn().mockResolvedValue(undefined)}
    onVerify={vi.fn().mockResolvedValue(undefined)}
    onPublish={vi.fn().mockResolvedValue(undefined)}
  />,
)

describe('compact exam import review', () => {
  it('uses a horizontal question strip and switches preview page with the selected question', () => {
    renderReview()

    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(2)
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    expect(document.querySelectorAll('.teacher-exam-import__question-list > button')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Câu trước' }).closest('.teacher-exam-import__question-list')).toBeNull()

    const strip = screen.getByRole('tablist', { name: 'Chọn câu hỏi' })
    Object.defineProperty(strip, 'scrollLeft', { value: 0, writable: true })
    fireEvent.wheel(strip, { deltaY: 120, deltaX: 0 })
    expect(strip.scrollLeft).toBe(120)

    fireEvent.click(screen.getByRole('button', { name: 'Câu tiếp theo' }))

    expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Câu 2/2')).toBeInTheDocument()
    expect(screen.getByText('Trang 2/2')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Giải và biện luận phương trình.')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Trình bày đủ các trường hợp.')).toBeInTheDocument()
    expect(document.querySelector('.teacher-exam-import__review-layout')?.children).toHaveLength(2)
  })

  it('keeps the warning on one summary row and selects a question from all issues', async () => {
    renderReview()

    expect(document.querySelector('.teacher-exam-import__issues .ant-alert-description')).not.toBeInTheDocument()
    expect(document.querySelector('.teacher-exam-import__issue-summary')).toHaveTextContent('2 điểm cần kiểm tra')

    fireEvent.click(screen.getByRole('button', { name: 'Xem tất cả' }))
    const issue = await screen.findByText('Kiểm tra lại hướng dẫn chấm tự luận.')
    fireEvent.click(issue.closest('button')!)

    await waitFor(() => expect(screen.getAllByRole('tab')[1]).toHaveAttribute('aria-selected', 'true'))
    expect(screen.getByText('Trang 2/2')).toBeInTheDocument()
  })
})
