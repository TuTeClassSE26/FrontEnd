import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AssignmentGradingContainer } from '@/features/assignments/components/teacher/grading/AssignmentGradingContainer'
import { createMockTeacherAssignmentGrading } from '@/mocks/assignments/teacherAssignmentGrading.mock-data'
import type { TeacherAssignmentGradingResponse } from '@/features/assignments/types/assignmentGrading.types'

const getGrading = vi.fn()
const saveAttemptGrades = vi.fn()
const unpublish = vi.fn()
const confirmDialog = vi.hoisted(() => vi.fn())

vi.mock('@/features/assignments/api/assignments.api', () => ({
  assignmentsApi: {
    getGrading: (...args: unknown[]) => getGrading(...args),
    saveAttemptGrades: (...args: unknown[]) => saveAttemptGrades(...args),
    unpublish: (...args: unknown[]) => unpublish(...args),
  },
}))

vi.mock('@/shared/components/ConfirmDialog', () => ({
  confirmDialog: (...args: unknown[]) => confirmDialog(...args),
}))

function toApi(data: ReturnType<typeof createMockTeacherAssignmentGrading>): TeacherAssignmentGradingResponse {
  return {
    assignmentId: data.assignmentId,
    classId: 'class-1',
    title: data.title,
    className: data.className,
    deadline: data.deadline,
    totalScore: data.totalScore,
    importJobId: 'job-1',
    questions: data.questions.map((question) => ({
      questionId: question.questionId,
      questionType: question.type === 'essay' ? 'ESSAY' : 'MCQ',
      content: question.content,
      score: question.score,
      options: (question.options ?? []).map((option, index) => ({
        optionId: option.label,
        label: option.label,
        content: option.content,
        isCorrect: option.label === question.correctOptionLabel,
        orderIndex: index + 1,
      })),
      correctOptionLabel: question.correctOptionLabel ?? null,
    })),
    students: data.students.map((student) => ({
      studentId: student.studentId,
      attemptId: student.studentId,
      name: student.name,
      status: student.status === 'graded' ? 'Graded' : student.status === 'late' ? 'Expired' : 'Submitted',
      submittedAt: '2026-09-19T21:00:00.000Z',
      generalComment: student.generalComment,
      answers: student.answers.map((answer) => ({
        questionId: answer.questionId,
        selectedOptionLabel: answer.selectedOptionLabel ?? null,
        answerText: answer.text ?? null,
        score: answer.score,
        comment: answer.comment,
        attachments: (answer.attachments ?? []).flatMap((attachment) => {
          if (attachment.kind === 'images') {
            return (attachment.imageUrls ?? []).map((url, index) => ({
              attachmentId: `${attachment.attachmentId}-${index}`,
              fileName: attachment.title,
              originalName: attachment.title,
              contentType: 'image/jpeg',
              kind: 'images',
              url,
              previewUrl: null,
              pageCount: 1,
            }))
          }
          return [{
            attachmentId: attachment.attachmentId,
            fileName: attachment.title,
            originalName: attachment.title,
            contentType: 'application/pdf',
            kind: 'pdf',
            url: attachment.pdfUrl || '',
            previewUrl: attachment.pdfUrl ?? null,
            pageCount: Math.max(attachment.pageCount, 1),
          }]
        }),
      })),
    })),
  }
}

describe('AssignmentGradingContainer', () => {
  beforeEach(() => {
    getGrading.mockReset()
    saveAttemptGrades.mockReset()
    unpublish.mockReset()
    confirmDialog.mockReset()
    confirmDialog.mockImplementation(async (options: { onConfirm?: () => unknown }) => {
      await options.onConfirm?.()
    })
    getGrading.mockResolvedValue(toApi(createMockTeacherAssignmentGrading('published-1')))
    saveAttemptGrades.mockResolvedValue({ attemptId: 'student-1', status: 'Graded', score: 3, totalScore: 10 })
  })

  it('renders submitted files and grades the selected student in the current session', async () => {
    render(<AssignmentGradingContainer assignmentId="published-1" onBack={vi.fn()} onRestoreToEditor={vi.fn()} onUnpublishToEditor={vi.fn()} />)

    expect(await screen.findByText('3/10 đã chấm')).toBeInTheDocument()
    expect(screen.getAllByText('Ảnh bài làm từ điện thoại').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Ảnh 1').length).toBeGreaterThan(0)
    expect(screen.getByText('Answerdocx.pdf')).toBeInTheDocument()
    expect(screen.getAllByText('Sai')).toHaveLength(2)
    fireEvent.click(screen.getByText('Trần Bảo Lan'))
    expect(screen.getAllByText('1 điểm')).toHaveLength(2)
    expect(screen.getAllByText('2.5/3 điểm')).toHaveLength(2)
    fireEvent.click(screen.getByText('Nguyễn Minh Anh'))
    fireEvent.change(document.querySelector('.assignment-grading__score input')!, { target: { value: '3' } })
    fireEvent.click(screen.getByText('Chấm & tiếp theo').closest('button')!)

    expect(await screen.findByText('4/10 đã chấm')).toBeInTheDocument()
    expect(screen.getByText('Trần Bảo Lan')).toBeInTheDocument()
  }, 10_000)

  it('filters the list to students needing manual grading', async () => {
    render(<AssignmentGradingContainer assignmentId="published-1" onBack={vi.fn()} onRestoreToEditor={vi.fn()} onUnpublishToEditor={vi.fn()} />)

    await screen.findByText('3/10 đã chấm')
    fireEvent.click(screen.getByRole('button', { name: 'Cần chấm' }))
    expect(screen.queryByText('Trần Bảo Lan', { selector: '.assignment-grading__student-list strong' })).not.toBeInTheDocument()
    expect(screen.getByText('Nguyễn Minh Anh', { selector: '.assignment-grading__student-list strong' })).toBeInTheDocument()
  })

  it('opens the selected submission thumbnail with score controls', async () => {
    render(<AssignmentGradingContainer assignmentId="published-1" onBack={vi.fn()} onRestoreToEditor={vi.fn()} onUnpublishToEditor={vi.fn()} />)

    fireEvent.click((await screen.findAllByText('Ảnh 1'))[0].closest('button')!)
    expect(screen.getByText('Điểm câu tự luận')).toBeInTheDocument()
    expect(screen.getByText('Lưu')).toBeInTheDocument()
    expect(screen.getAllByText('Ảnh bài làm từ điện thoại').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /Vừa khung/ })).toHaveClass('is-active')
    expect(screen.getByRole('button', { name: /Tẩy/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Xóa ghi chú trang/ })).toBeDisabled()
  })

  it('unpublishes a published exam back to the import editor', async () => {
    const onUnpublishToEditor = vi.fn()
    unpublish.mockResolvedValue({
      assignmentId: 'published-1',
      jobId: 'job-1',
      classId: 'class-9',
      assignmentStatus: 'Draft',
      jobStatus: 'REVIEW_REQUIRED',
    })
    render(<AssignmentGradingContainer assignmentId="published-1" onBack={vi.fn()} onRestoreToEditor={vi.fn()} onUnpublishToEditor={onUnpublishToEditor} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Cài đặt bài tập' }))
    fireEvent.click(await screen.findByText('Chỉnh sửa lại đề'))

    await waitFor(() => expect(unpublish).toHaveBeenCalledWith('published-1'))
    expect(onUnpublishToEditor).toHaveBeenCalledWith('job-1', 'class-9')
  })
})
