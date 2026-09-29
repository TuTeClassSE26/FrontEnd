import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { message } from 'antd'
import { AssignmentGradingContainer } from '@/features/assignments/components/teacher/grading/AssignmentGradingContainer'
import { RestoredAssignmentEditorContainer } from '@/features/assignments/components/teacher/restored-editor/RestoredAssignmentEditorContainer'
import { TeacherAssignmentListScreen } from '@/features/assignments/components/teacher/list/TeacherAssignmentListScreen'
import { TeacherAssignmentTable } from '@/features/assignments/components/teacher/list/TeacherAssignmentTable'
import { SessionDetailSidebar } from '@/features/schedules/components/session-detail/SessionDetailSidebar'
import { resetMockDeletedAssignments, restoreMockAssignment, softDeleteMockAssignment } from '@/mocks/assignments/assignmentSoftDelete.mock-store'
import type { TeacherAssignmentSummary } from '@/features/assignments/types/assignment.types'
import { teacherGradingApi } from '@/features/grading/api/teacherGrading.api'
import { createMockTeacherAssignmentGrading } from '@/mocks/assignments/teacherAssignmentGrading.mock-data'

const confirmDialogMock = vi.hoisted(() => vi.fn())

vi.mock('@/shared/components/ConfirmDialog', () => ({
  confirmDialog: confirmDialogMock,
}))

vi.mock('@/features/grading/api/teacherGrading.api', () => ({
  teacherGradingApi: {
    getGrading: vi.fn(),
    saveAttemptGrades: vi.fn(),
    getAnnotations: vi.fn(async () => ({ attemptId: '', questionId: '', attachmentId: '', revision: 0, layers: [] })),
    saveAnnotations: vi.fn(async () => ({ attemptId: '', questionId: '', attachmentId: '', revision: 1, layers: [] })),
    getDocxPreview: vi.fn(),
    getAttachmentFile: vi.fn(async () => new Blob()),
  },
}))

vi.mock('@/features/assignments/api/assignments.api', () => ({
  assignmentsApi: {
    unpublish: vi.fn(),
  },
}))

vi.mock('@/features/assignments/components/teacher/editor/AssignmentRichTextEditor', () => ({
  AssignmentRichTextEditor: ({
    value,
    onChange,
    label,
  }: {
    value: string
    onChange: (value: string) => void
    label: string
  }) => (
    <textarea aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} />
  ),
}))

const assignment: TeacherAssignmentSummary = {
  assignmentId: 'published-1',
  classId: 'class-1',
  lessonId: null,
  title: 'Bài tập đã xóa mẫu',
  assignmentType: 'Exam',
  isExam: true,
  deadline: '2026-09-20T10:00:00Z',
  durationMinutes: 45,
  allowLateSubmission: false,
  description: null,
  sessionId: 'session-1',
  status: 'PUBLISHED',
  submittedCount: 0,
  totalStudentCount: 20,
  needsGradingCount: 0,
  session: { sessionId: 'session-1', startDateTime: '2026-09-20T08:00:00Z', endDateTime: '2026-09-20T10:00:00Z', status: 'Scheduled', lesson: null },
  importJobId: null,
}

const listProps = {
  classes: [{ classId: 'class-1', className: 'Toán 9A', studentCount: 20, imageUrl: null, status: 'Active' as const, tone: 'blue' as const }],
  selectedClassId: 'class-1',
  assignments: [],
  drafts: [],
  classFilter: { status: 'All' as const, classes: [], isLoading: false, error: null, cycleStatus: vi.fn(), retry: vi.fn() },
  isAssignmentsLoading: false,
  error: null,
  importPath: '/teacher/assignments/import?classId=class-1',
  onClassChange: vi.fn(),
  onOpenDraft: vi.fn(),
  openingDraftId: null,
  draftOpenError: null,
  onRetry: vi.fn(),
}

describe('assignment soft-delete mock', () => {
  beforeEach(() => {
    resetMockDeletedAssignments()
    vi.mocked(teacherGradingApi.getGrading).mockResolvedValue({
      assignmentId: 'published-1',
      classId: 'class-1',
      title: 'Khảo sát và vẽ đồ thị hàm số',
      className: 'Toán 9A',
      deadline: '2026-09-19T21:00:00.000Z',
      totalScore: 10,
      importJobId: 'job-1',
      questions: createMockTeacherAssignmentGrading('published-1').questions.map((question) => ({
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
      students: createMockTeacherAssignmentGrading('published-1').students.map((student) => ({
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
          attachments: [],
        })),
      })),
    })
    vi.mocked(teacherGradingApi.saveAttemptGrades).mockResolvedValue({
      attemptId: 'student-1',
      status: 'Submitted',
      score: 0,
      totalScore: 10,
    })
  })
  afterEach(() => {
    resetMockDeletedAssignments()
    message.destroy()
    confirmDialogMock.mockReset()
  })

  it('changes the grading settings action from delete to restore', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <AssignmentGradingContainer assignmentId="published-1" onBack={vi.fn()} onRestoreToEditor={vi.fn()} onUnpublishToEditor={vi.fn()} />
      </QueryClientProvider>,
    )

    fireEvent.click(await screen.findByLabelText('Cài đặt bài tập'))
    fireEvent.click(screen.getByText('Xóa'))
    expect(window.sessionStorage.getItem('tuteclass.mock.assignment-lifecycle')).toBeNull()
    expect(confirmDialogMock).toHaveBeenCalledWith(expect.objectContaining({ title: 'Xóa bài tập' }))
    confirmDialogMock.mock.calls[0][0].onConfirm()
    expect(window.sessionStorage.getItem('tuteclass.mock.assignment-lifecycle')).toContain('published-1')
    expect(await screen.findByText('Đã xóa bài tập thành công.', undefined, { timeout: 5_000 })).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Cài đặt bài tập'))
    fireEvent.click(screen.getByText('Khôi phục'))
    expect(window.sessionStorage.getItem('tuteclass.mock.assignment-lifecycle')).toContain('published-1')
    expect(confirmDialogMock).toHaveBeenCalledWith(expect.objectContaining({ title: 'Khôi phục bài tập' }))
    confirmDialogMock.mock.calls[1][0].onConfirm()
    expect(window.sessionStorage.getItem('tuteclass.mock.assignment-lifecycle')).toContain('restored_draft')
    expect(await screen.findByText('Đã khôi phục bài tập thành công.', undefined, { timeout: 5_000 })).toBeInTheDocument()
  }, 15_000)

  it('renders deleted assignments in their own tab and restores them', () => {
    const onRestoreAssignment = vi.fn()
    render(<MemoryRouter><TeacherAssignmentListScreen {...listProps} deletedAssignments={[assignment]} onRestoreAssignment={onRestoreAssignment} /></MemoryRouter>)

    fireEvent.click(screen.getByText('Bài tập đã xóa'))
    expect(screen.getByText('Bài tập đã xóa mẫu')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Khôi phục/i }))
    expect(onRestoreAssignment).toHaveBeenCalledWith('published-1')
  })

  it('hides mock-deleted assignments in the session detail sidebar', () => {
    render(<MemoryRouter><SessionDetailSidebar sessionId="session-1" isTeacher assignments={[{
      assignmentId: 'published-1', title: 'Bài tập đã xóa mẫu', isExam: true, assignmentType: 'Exam', deadline: null,
      durationMinutes: null, totalScore: null, status: 'Published', submittedCount: 0, totalStudentCount: 20,
    }]} /></MemoryRouter>)

    expect(screen.getByText('Bài tập đã xóa mẫu')).toBeInTheDocument()
    act(() => softDeleteMockAssignment('published-1'))
    expect(screen.queryByText('Bài tập đã xóa mẫu')).not.toBeInTheDocument()
    expect(screen.getByText('Chưa có bài tập nào trong buổi học này.')).toBeInTheDocument()
  })

  it('opens restored drafts in the mock editor and republishes them after confirmation', () => {
    restoreMockAssignment('published-1')
    const onPublished = vi.fn()
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <RestoredAssignmentEditorContainer assignmentId="published-1" onBack={vi.fn()} onPublished={onPublished} />
      </QueryClientProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: /Tiếp: Thiết lập bài tập/i }))
    fireEvent.click(screen.getByRole('button', { name: /Xuất bản lại/i }))
    expect(confirmDialogMock).toHaveBeenCalledWith(expect.objectContaining({ title: 'Xuất bản lại bài tập' }))
    confirmDialogMock.mock.calls[0][0].onConfirm()
    expect(window.sessionStorage.getItem('tuteclass.mock.assignment-lifecycle')).toBe('{}')
    expect(onPublished).toHaveBeenCalledOnce()
  }, 15_000)

  it('links a restored draft to the mock editor instead of grading', () => {
    render(<MemoryRouter><TeacherAssignmentTable assignments={[{ ...assignment, status: 'DRAFT', mockLifecycle: 'restored_draft' }]} /></MemoryRouter>)
    expect(screen.getByRole('link', { name: /Bài tập đã xóa mẫu/i })).toHaveAttribute('href', '/teacher/assignments/published-1/restore-editor?classId=class-1')
  })
})
