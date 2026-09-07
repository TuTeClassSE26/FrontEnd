import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { message } from 'antd'
import { AssignmentGradingContainer } from '@/features/assignments/components/teacher/grading/AssignmentGradingContainer'
import { TeacherAssignmentListScreen } from '@/features/assignments/components/teacher/list/TeacherAssignmentListScreen'
import { SessionDetailSidebar } from '@/features/schedules/components/session-detail/SessionDetailSidebar'
import { resetMockDeletedAssignments, softDeleteMockAssignment } from '@/mocks/assignments/assignmentSoftDelete.mock-store'
import type { TeacherAssignmentSummary } from '@/features/assignments/types/assignment.types'

const confirmDialogMock = vi.hoisted(() => vi.fn())

vi.mock('@/shared/components/ConfirmDialog', () => ({
  confirmDialog: confirmDialogMock,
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
  beforeEach(() => resetMockDeletedAssignments())
  afterEach(() => {
    resetMockDeletedAssignments()
    message.destroy()
    confirmDialogMock.mockReset()
  })

  it('changes the grading settings action from delete to restore', async () => {
    render(<AssignmentGradingContainer assignmentId="published-1" onBack={vi.fn()} />)

    fireEvent.click(screen.getByLabelText('Cài đặt bài tập'))
    fireEvent.click(screen.getByText('Xóa'))
    expect(window.sessionStorage.getItem('tuteclass.mock.soft-deleted-assignment-ids')).toBeNull()
    expect(confirmDialogMock).toHaveBeenCalledWith(expect.objectContaining({ title: 'Xóa bài tập' }))
    confirmDialogMock.mock.calls[0][0].onConfirm()
    expect(window.sessionStorage.getItem('tuteclass.mock.soft-deleted-assignment-ids')).toContain('published-1')
    expect(await screen.findByText('Đã xóa bài tập thành công.')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Cài đặt bài tập'))
    fireEvent.click(screen.getByText('Khôi phục'))
    expect(window.sessionStorage.getItem('tuteclass.mock.soft-deleted-assignment-ids')).toContain('published-1')
    expect(confirmDialogMock).toHaveBeenCalledWith(expect.objectContaining({ title: 'Khôi phục bài tập' }))
    confirmDialogMock.mock.calls[1][0].onConfirm()
    expect(window.sessionStorage.getItem('tuteclass.mock.soft-deleted-assignment-ids')).toBe('[]')
    expect(await screen.findByText('Đã khôi phục bài tập thành công.')).toBeInTheDocument()
  })

  it('renders deleted assignments in their own tab and restores them', () => {
    const onRestoreAssignment = vi.fn()
    render(<MemoryRouter><TeacherAssignmentListScreen {...listProps} deletedAssignments={[assignment]} onRestoreAssignment={onRestoreAssignment} /></MemoryRouter>)

    fireEvent.click(screen.getByText('Bài tập đã xóa'))
    expect(screen.getByText('Bài tập đã xóa mẫu')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Khôi phục/i }))
    expect(onRestoreAssignment).toHaveBeenCalledWith('published-1')
  })

  it('hides mock-deleted assignments in the session detail sidebar', () => {
    render(<MemoryRouter><SessionDetailSidebar assignments={[{
      assignmentId: 'published-1', title: 'Bài tập đã xóa mẫu', isExam: true, assignmentType: 'Exam', deadline: null,
      durationMinutes: null, totalScore: null, status: 'Published', submittedCount: 0, totalStudentCount: 20,
    }]} /></MemoryRouter>)

    expect(screen.getByText('Bài tập đã xóa mẫu')).toBeInTheDocument()
    act(() => softDeleteMockAssignment('published-1'))
    expect(screen.queryByText('Bài tập đã xóa mẫu')).not.toBeInTheDocument()
    expect(screen.getByText('Chưa có bài tập nào trong buổi học này.')).toBeInTheDocument()
  })
})
