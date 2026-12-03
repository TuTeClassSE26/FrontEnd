import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import dayjs from 'dayjs'
// Attendance networking is covered separately; these tests exercise schedule cancellation.
vi.mock('@/features/attendance', () => ({
  SessionAttendanceMetaCard: () => null,
}))
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router-dom'
import { ScheduleGrid } from '@/features/schedules/components/calendar/ScheduleGrid'
import { ScheduleDetailModal } from '@/features/schedules/components/session-detail/ScheduleDetailModal'
import { buildSessionDetailViewModel } from '@/features/schedules/services/sessionDetailMapper'
import { getPreviewConflicts } from '@/features/schedules/utils/scheduleEditPreview.utils'
import type {
  ScheduleSessionDetailDto,
  ScheduleSessionDto,
} from '@/features/schedules/types/schedule.types'

const mocks = vi.hoisted(() => ({
  detail: null as ScheduleSessionDetailDto | null,
  updateStatus: vi.fn(),
}))

vi.mock('@/features/schedules/hooks/useSchedules', () => ({
  useScheduleSessionDetail: () => ({
    data: mocks.detail,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  }),
  useUpdateSessionStatusMutation: () => ({
    isPending: false,
    mutateAsync: mocks.updateStatus,
  }),
}))

vi.mock('@/features/schedules/hooks/useSessionComments', () => ({
  useSessionComments: () => ({
    data: { canComment: true, cannotCommentReason: null, comments: [] },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useSessionCommentMutations: () => ({
    create: { isPending: false, mutateAsync: vi.fn() },
    update: { isPending: false, mutateAsync: vi.fn() },
    remove: { isPending: false, mutateAsync: vi.fn() },
  }),
}))

vi.mock('@/features/schedules/hooks/useSessionLesson', () => ({
  useUpdateSessionLessonMutation: () => ({ isPending: false, mutateAsync: vi.fn() }),
}))

const scheduledDetail: ScheduleSessionDetailDto = {
  sessionId: 'session-1',
  classId: 'class-1',
  className: 'Lớp Toán',
  startDateTime: '2026-08-25T02:00:00.000Z',
  endDateTime: '2026-08-25T03:30:00.000Z',
  status: 'Scheduled',
  location: 'Phòng A',
  meetingLink: null,
  sessionDurationMinutes: 90,
  assignments: [],
}

const cancelledDetail: ScheduleSessionDetailDto = {
  ...scheduledDetail,
  status: 'Cancelled',
  cancellationReason: 'Giáo viên bận công việc đột xuất',
}

const weekDays = [{
  date: new Date('2026-08-25T00:00:00.000Z'),
  dayName: 'Thứ 3',
  dayNumber: 25,
  isToday: false,
  dateIso: '2026-08-25',
}]

function renderDetail(isTeacher = true) {
  return render(
    <MemoryRouter>
      <ScheduleDetailModal
        sessionId="session-1"
        onClose={vi.fn()}
        isTeacher={isTeacher}
        onEditSession={vi.fn()}
        onDeleteSession={vi.fn()}
      />
    </MemoryRouter>
  )
}

describe('cancelled schedule session', () => {
  beforeEach(() => {
    mocks.detail = scheduledDetail
    mocks.updateStatus.mockResolvedValue(cancelledDetail)
  })

  it.each([
    ['with a reason', 'Giáo viên bận', 'Giáo viên bận'],
    ['without a reason', '', null],
  ])('marks a Scheduled session as Cancelled %s', async (_, reason, expectedReason) => {
    const { unmount } = renderDetail()

    fireEvent.click(screen.getByRole('button', { name: 'Thao tác buổi học' }))
    fireEvent.click(await screen.findByText('Đánh dấu nghỉ'))

    if (reason) {
      fireEvent.change(screen.getByLabelText('Lý do nghỉ (không bắt buộc)'), {
        target: { value: reason },
      })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận nghỉ' }))

    await waitFor(() => expect(mocks.updateStatus).toHaveBeenCalledWith({
      status: 'Cancelled',
      cancellationReason: expectedReason,
    }))
    await waitFor(() => expect(screen.queryByRole('dialog', {
      name: 'Đánh dấu buổi học là Nghỉ',
    })).not.toBeInTheDocument())
    unmount()
  }, 15_000)

  it('shows the cancelled reason to students without management actions', () => {
    mocks.detail = { ...cancelledDetail, startDateTime: '2099-08-25T02:00:00.000Z' }
    renderDetail(false)

    expect(screen.getByText('Buổi học nghỉ')).toBeInTheDocument()
    expect(screen.getByText(cancelledDetail.cancellationReason!)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Thao tác buổi học' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Thêm bài tập' })).not.toBeInTheDocument()
    expect(document.querySelector('.sd-edit-meta-btn')).not.toBeInTheDocument()
  })

  it('opens the assignment source chooser for a future teacher session', () => {
    mocks.detail = { ...scheduledDetail, startDateTime: new Date(Date.now() + 86_400_000).toISOString() }
    const router = createMemoryRouter(
      [{
        path: '*',
        element: (
          <ScheduleDetailModal
            sessionId="session-1"
            onClose={vi.fn()}
            isTeacher
            onEditSession={vi.fn()}
            onDeleteSession={vi.fn()}
          />
        ),
      }],
      { initialEntries: ['/'] },
    )
    render(<RouterProvider router={router} />)

    fireEvent.click(screen.getByRole('button', { name: 'Thêm bài tập' }))

    expect(screen.getByRole('dialog', { name: 'Chọn cách tạo bài tập' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Tạo bằng AI/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Upload file đề có sẵn/ }))

    expect(`${router.state.location.pathname}${router.state.location.search}`).toBe(
      '/teacher/assignments/import?classId=class-1&sessionId=session-1',
    )
    // The date chip has no "not available yet" edit button; lesson info is edited from the description.
    expect(document.querySelector('.sd-edit-meta-btn')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sửa thông tin buổi học' })).toBeInTheDocument()
  })

  it('locks assignment creation for completed sessions', () => {
    mocks.detail = { ...scheduledDetail, startDateTime: '2000-08-25T02:00:00.000Z', status: 'Completed' }
    renderDetail()

    expect(screen.queryByRole('link', { name: 'Thêm bài tập' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Thêm bài tập' })).toHaveClass('is-disabled')
  })

  it('shows published assignments as compact rows with submitted student counts', () => {
    mocks.detail = {
      ...scheduledDetail,
      assignments: [{
        assignmentId: 'assignment-1',
        title: 'Kiểm tra chương 3',
        isExam: true,
        assignmentType: 'Exam',
        deadline: '2026-09-08T04:00:00Z',
        durationMinutes: 45,
        totalScore: 10,
        status: 'Published',
        submittedCount: 3,
        totalStudentCount: 20,
      }],
    }
    renderDetail()

    expect(screen.getByRole('button', { name: 'Bài tập' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tài liệu' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Kiểm tra' })).not.toBeInTheDocument()
    expect(screen.getByText('Kiểm tra chương 3')).toBeInTheDocument()
    expect(screen.getByText('3/20 đã làm')).toBeInTheDocument()
    expect(document.querySelector('.sd-assignment-card__icon')).toBeInTheDocument()
    expect(screen.queryByText('Bài kiểm tra')).not.toBeInTheDocument()
    expect(screen.queryByText('45 phút')).not.toBeInTheDocument()
    expect(screen.queryByText('10 điểm')).not.toBeInTheDocument()
    expect(document.querySelector('.sd-assignment-card__heading')).not.toBeInTheDocument()
  })

  it('lets a student open an assignment from the session without offering to add one', async () => {
    mocks.detail = {
      ...scheduledDetail,
      startDateTime: '2099-08-25T02:00:00.000Z',
      assignments: [{
        assignmentId: 'assignment-1', title: 'Kiểm tra chương 3', isExam: true, assignmentType: 'Exam',
        deadline: '2099-09-08T04:00:00Z', durationMinutes: 45, totalScore: 10, status: 'Published',
        submittedCount: null, totalStudentCount: null,
      }],
    }
    const onClose = vi.fn()
    const onOpenAssignment = vi.fn().mockResolvedValue(true)
    render(
      <MemoryRouter>
        <ScheduleDetailModal sessionId="session-1" onClose={onClose} isTeacher={false} onOpenAssignment={onOpenAssignment} />
      </MemoryRouter>
    )

    expect(screen.queryByRole('button', { name: 'Thêm bài tập' })).not.toBeInTheDocument()
    expect(document.querySelector('.sd-list-add')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Làm bài Kiểm tra chương 3' }))
    expect(onOpenAssignment).toHaveBeenCalledWith('class-1', 'assignment-1')
    await waitFor(() => expect(onClose).toHaveBeenCalled())
  })

  it('does not invent a submitted count while assignment statistics are unavailable', () => {
    mocks.detail = {
      ...scheduledDetail,
      assignments: [{
        assignmentId: 'assignment-without-stats',
        title: 'Bài tập chưa tải thống kê',
        isExam: false,
        assignmentType: 'Homework',
        deadline: null,
        durationMinutes: null,
        totalScore: null,
        status: 'Published',
        submittedCount: null,
        totalStudentCount: null,
      }],
    }
    renderDetail()

    expect(screen.getByText('Bài tập chưa tải thống kê')).toBeInTheDocument()
    expect(screen.getByText('Không có hạn nộp')).toBeInTheDocument()
    expect(screen.queryByText(/\d+\/\d+ đã làm/)).not.toBeInTheDocument()
  })

  it('offers only restore for a Cancelled session and sends the restore payload', async () => {
    mocks.detail = cancelledDetail
    mocks.updateStatus.mockResolvedValue(scheduledDetail)
    renderDetail()

    fireEvent.click(screen.getByRole('button', { name: 'Thao tác buổi học' }))
    fireEvent.click(await screen.findByText('Khôi phục buổi học'))

    expect(screen.queryByText('Sửa lịch')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Khôi phục' }))

    await waitFor(() => expect(mocks.updateStatus).toHaveBeenCalledWith({
      status: 'Scheduled',
      cancellationReason: null,
    }))
  })

  it('keeps the restore dialog open when the backend rejects the transition', async () => {
    mocks.detail = cancelledDetail
    mocks.updateStatus.mockRejectedValue(new Error('Không thể khôi phục buổi học.'))
    renderDetail()

    fireEvent.click(screen.getByRole('button', { name: 'Thao tác buổi học' }))
    fireEvent.click(await screen.findByText('Khôi phục buổi học'))
    fireEvent.click(screen.getByRole('button', { name: 'Khôi phục' }))

    expect(await screen.findByText('Không thể khôi phục buổi học.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Khôi phục' })).toBeInTheDocument()
    expect(screen.getByText(cancelledDetail.cancellationReason!)).toBeInTheDocument()
  })

  it('maps cancellation fields and renders an X on the calendar without edit actions', () => {
    const viewModel = buildSessionDetailViewModel(cancelledDetail, true)
    expect(viewModel.isCancelled).toBe(true)
    expect(viewModel.cancellationReason).toBe(cancelledDetail.cancellationReason)

    const calendarSession: ScheduleSessionDto = {
      sessionId: cancelledDetail.sessionId,
      classId: cancelledDetail.classId,
      className: cancelledDetail.className,
      startDateTime: cancelledDetail.startDateTime,
      endDateTime: cancelledDetail.endDateTime,
      isOnline: false,
      status: 'Cancelled',
    }
    const { container } = render(
      <ScheduleGrid
        currentWeekDays={weekDays}
        sessions={[calendarSession]}
        onSelectSession={vi.fn()}
        onEditSession={vi.fn()}
        isTeacher
      />
    )

    expect(container.querySelector('.teacher-schedule-card.is-cancelled')).toBeInTheDocument()
    expect(container.querySelector('.teacher-schedule-card__cancelled-circle')).toBeInTheDocument()
    expect(container.querySelector('.teacher-schedule-card__completed-circle')).not.toBeInTheDocument()
    expect(container.querySelector('.teacher-schedule-card__menu-btn')).not.toBeInTheDocument()
  })

  it('keeps the completed checkmark distinct from the cancelled X', () => {
    const completedSession: ScheduleSessionDto = {
      sessionId: 'session-completed',
      classId: scheduledDetail.classId,
      className: scheduledDetail.className,
      startDateTime: scheduledDetail.startDateTime,
      endDateTime: scheduledDetail.endDateTime,
      isOnline: false,
      status: 'Completed',
    }
    const { container } = render(
      <ScheduleGrid
        currentWeekDays={weekDays}
        sessions={[completedSession]}
        onSelectSession={vi.fn()}
        isTeacher
      />
    )

    expect(container.querySelector('.teacher-schedule-card__completed-circle')).toBeInTheDocument()
    expect(container.querySelector('.teacher-schedule-card__cancelled-circle')).not.toBeInTheDocument()
    expect(container.querySelector('.teacher-schedule-card__absent-badge')).not.toBeInTheDocument()
  })

  it('styles an absent student session yellow without a check or Vắng badge', () => {
    const completedSession: ScheduleSessionDto = {
      sessionId: 'session-completed',
      classId: scheduledDetail.classId,
      className: scheduledDetail.className,
      startDateTime: scheduledDetail.startDateTime,
      endDateTime: scheduledDetail.endDateTime,
      isOnline: false,
      status: 'Completed',
      myAttendanceStatus: 'Absent',
    }
    const { container, rerender } = render(
      <ScheduleGrid
        currentWeekDays={weekDays}
        sessions={[completedSession]}
        onSelectSession={vi.fn()}
        isTeacher={false}
      />
    )
    expect(container.querySelector('.teacher-schedule-card.is-absent')).toBeInTheDocument()
    expect(container.querySelector('.teacher-schedule-card__absent-badge')).not.toBeInTheDocument()
    expect(container.querySelector('.teacher-schedule-card__completed-circle')).not.toBeInTheDocument()

    rerender(
      <ScheduleGrid
        currentWeekDays={weekDays}
        sessions={[{ ...completedSession, myAttendanceStatus: null }]}
        onSelectSession={vi.fn()}
        isTeacher={false}
      />
    )
    expect(container.querySelector('.teacher-schedule-card.is-absent')).toBeInTheDocument()
    expect(container.querySelector('.teacher-schedule-card__completed-circle')).not.toBeInTheDocument()

    rerender(
      <ScheduleGrid
        currentWeekDays={weekDays}
        sessions={[{ ...completedSession, myAttendanceStatus: 'Present' }]}
        onSelectSession={vi.fn()}
        isTeacher={false}
      />
    )
    expect(container.querySelector('.teacher-schedule-card.is-absent')).not.toBeInTheDocument()
    expect(container.querySelector('.teacher-schedule-card__completed-circle')).toBeInTheDocument()
  })

  it('offers cancel and restore actions from the calendar menu', async () => {
    const onMarkCancelled = vi.fn()
    const onRestore = vi.fn()
    const scheduledSession: ScheduleSessionDto = {
      sessionId: scheduledDetail.sessionId,
      classId: scheduledDetail.classId,
      className: scheduledDetail.className,
      startDateTime: scheduledDetail.startDateTime,
      endDateTime: scheduledDetail.endDateTime,
      isOnline: false,
      status: 'Scheduled',
    }
    const { unmount } = render(
      <ScheduleGrid
        currentWeekDays={weekDays}
        sessions={[scheduledSession]}
        onSelectSession={vi.fn()}
        onMarkSessionCancelled={onMarkCancelled}
        isTeacher
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Thao tác buổi học' }))
    fireEvent.click(await screen.findByText('Đánh dấu nghỉ'))
    expect(onMarkCancelled).toHaveBeenCalledWith(scheduledSession.sessionId)
    unmount()

    render(
      <ScheduleGrid
        currentWeekDays={weekDays}
        sessions={[{ ...scheduledSession, status: 'Cancelled' }]}
        onSelectSession={vi.fn()}
        onRestoreSession={onRestore}
        isTeacher
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Thao tác buổi học' }))
    fireEvent.click(await screen.findByText('Khôi phục buổi học'))
    expect(onRestore).toHaveBeenCalledWith(scheduledSession.sessionId)
  })

  it('reserves space below the cancellation reason counter', async () => {
    renderDetail()

    fireEvent.click(screen.getByRole('button', { name: 'Thao tác buổi học' }))
    fireEvent.click(await screen.findByText('Đánh dấu nghỉ'))

    expect(screen.getByLabelText('Lý do nghỉ (không bắt buộc)').closest('.sd-status-dialog__reason-field')).toBeInTheDocument()
  })

  it('keeps a Cancelled occurrence as a reserved conflict in pattern preview', () => {
    const affectedDate = dayjs('2026-08-25')
    const cancelledSession: ScheduleSessionDto = {
      sessionId: cancelledDetail.sessionId,
      classId: cancelledDetail.classId,
      patternId: 'pattern-1',
      className: cancelledDetail.className,
      startDateTime: cancelledDetail.startDateTime,
      endDateTime: cancelledDetail.endDateTime,
      isOnline: false,
      status: 'Cancelled',
    }

    const conflicts = getPreviewConflicts(
      [cancelledSession],
      [affectedDate],
      dayjs('09:00', 'HH:mm'),
      dayjs('10:30', 'HH:mm'),
      {
        scope: 'pattern',
        sessionId: 'another-session',
        patternId: 'pattern-1',
        effectiveFrom: affectedDate,
      }
    )

    expect(conflicts).toEqual([cancelledSession])
  })
})
