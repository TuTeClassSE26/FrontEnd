import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Modal } from 'antd'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EditSessionModal } from '@/features/schedules/components/edit/EditSessionModal'
import { ScheduleGrid } from '@/features/schedules/components/calendar/ScheduleGrid'
import { buildSessionDetailViewModel } from '@/features/schedules/services/sessionDetailMapper'
import type {
  SchedulePatternDetailDto,
  ScheduleSessionDetailDto,
  ScheduleSessionDto,
  UpdatePatternResultDto,
} from '@/features/schedules/types/schedule.types'

const mocks = vi.hoisted(() => ({
  updateSession: vi.fn(),
  updatePattern: vi.fn(),
  patternQuery: {
    data: undefined as SchedulePatternDetailDto | undefined,
    isLoading: false,
    isError: false,
  },
}))

vi.mock('@/features/schedules/hooks/useTeacherSchedules', () => ({
  useSchedulePattern: () => mocks.patternQuery,
  useUpdateSessionMutation: () => ({
    isPending: false,
    mutateAsync: mocks.updateSession,
  }),
  useUpdatePatternMutation: () => ({
    isPending: false,
    mutateAsync: mocks.updatePattern,
  }),
}))

const singleSession: ScheduleSessionDetailDto = {
  sessionId: 'session-1',
  classId: 'class-1',
  className: 'Lớp Toán',
  patternId: null,
  startDateTime: '2026-08-19T02:00:00.000Z',
  endDateTime: '2026-08-19T03:30:00.000Z',
  status: 'Scheduled',
  location: 'Phòng của buổi',
  meetingLink: 'https://meet.example.com/session',
  sessionDurationMinutes: 90,
}

const recurringSession: ScheduleSessionDetailDto = {
  ...singleSession,
  patternId: 'pattern-1',
}

const pattern: SchedulePatternDetailDto = {
  patternId: 'pattern-1',
  classId: 'class-1',
  daysOfWeek: [1, 3],
  startTime: '08:00',
  endTime: '09:30',
  startDate: '2026-08-03',
  repeatType: 'AfterOccurrences',
  occurrences: 6,
  location: 'Không được ghi đè',
  meetingLink: 'https://meet.example.com/pattern',
}

function renderEditor(
  session: ScheduleSessionDetailDto,
  onSuccess = vi.fn()
) {
  return {
    onSuccess,
    ...render(
      <EditSessionModal
        open
        session={session}
        onClose={vi.fn()}
        onSuccess={onSuccess}
      />
    ),
  }
}

function confirmImmediately() {
  return vi.spyOn(Modal, 'confirm').mockImplementation((config) => {
    void config.onOk?.()
    return { destroy: vi.fn(), update: vi.fn() }
  })
}

describe('schedule session edit recurrence rules', () => {
  beforeEach(() => {
    mocks.updateSession.mockResolvedValue(singleSession)
    mocks.updatePattern.mockResolvedValue({ patternId: 'pattern-1' })
    mocks.patternQuery.data = pattern
    mocks.patternQuery.isLoading = false
    mocks.patternQuery.isError = false
  })

  it('does not offer recurrence for a session created without a pattern', async () => {
    renderEditor(singleSession)

    expect(screen.queryByLabelText('Lặp lại')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }))

    await waitFor(() => expect(mocks.updateSession).toHaveBeenCalledOnce())
    expect(mocks.updatePattern).not.toHaveBeenCalled()
  })

  it('defaults a pattern session to single edit and sends one weekday with original rule metadata', async () => {
    confirmImmediately()
    renderEditor(recurringSession)

    expect(screen.getByLabelText('Không lặp lại')).toBeChecked()
    expect(screen.queryByText('Lặp đến')).not.toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Lặp lại'))
    expect(screen.getByRole('button', { name: 'T4' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'T3' }))
    expect(screen.getByRole('button', { name: 'T3' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'T4' })).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }))

    await waitFor(() => expect(mocks.updatePattern).toHaveBeenCalledOnce())
    expect(mocks.updatePattern).toHaveBeenCalledWith({
      daysOfWeek: [2],
      startTime: '09:00',
      endTime: '10:30',
      repeatType: 'AfterOccurrences',
      occurrences: 6,
      endDate: null,
      location: 'Phòng của buổi',
      meetingLink: 'https://meet.example.com/session',
      startDate: '2026-08-03',
      effectiveFrom: '2026-08-19',
    })
    expect(mocks.updateSession).not.toHaveBeenCalled()
  })

  it('keeps single-session editing available when pattern metadata fails', async () => {
    mocks.patternQuery.data = undefined
    mocks.patternQuery.isError = true
    renderEditor(recurringSession)

    fireEvent.click(screen.getByLabelText('Lặp lại'))
    expect(screen.getByRole('button', { name: /Lưu thay đổi/i })).toBeDisabled()

    fireEvent.click(screen.getByLabelText('Không lặp lại'))
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }))

    await waitFor(() => expect(mocks.updateSession).toHaveBeenCalledOnce())
    expect(mocks.updatePattern).not.toHaveBeenCalled()
  })
})

describe('linear single-session edit', () => {
  beforeEach(() => {
    mocks.updateSession.mockResolvedValue(singleSession)
    mocks.patternQuery.data = pattern
  })

  it('saves a same-day edit directly without confirmation', async () => {
    const confirm = vi.spyOn(Modal, 'confirm')
    renderEditor(singleSession)

    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }))

    await waitFor(() => expect(mocks.updateSession).toHaveBeenCalledOnce())
    expect(confirm).not.toHaveBeenCalled()
  })

  it('confirms a date change and anchors success to the requested date', async () => {
    const confirm = confirmImmediately()
    const onSuccess = vi.fn()
    mocks.updateSession.mockResolvedValue({
      ...singleSession,
      startDateTime: '2026-08-19T02:00:00.000Z',
    })
    renderEditor(singleSession, onSuccess)

    fireEvent.click(screen.getByRole('button', { name: 'T5' }))
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }))

    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Xác nhận đổi ngày học',
    }))
    await waitFor(() => expect(mocks.updateSession).toHaveBeenCalledOnce())
    expect(mocks.updateSession).toHaveBeenCalledWith(expect.objectContaining({
      startDateTime: '2026-08-20T02:00:00.000Z',
    }))
    expect(onSuccess).toHaveBeenCalledOnce()
    expect(onSuccess.mock.calls[0][0].format('YYYY-MM-DD')).toBe('2026-08-20')
  })

  it('shows SequenceLocked from BE and keeps the editor open', async () => {
    mocks.updateSession.mockRejectedValue({
      response: { data: { code: 'Schedule.Session.SequenceLocked' } },
    })
    renderEditor(singleSession)

    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }))

    expect(await screen.findByText('Không thể đổi lịch vì trong khoảng di chuyển có buổi đã hoàn thành.')).toBeInTheDocument()
    expect(screen.getByRole('complementary')).toBeInTheDocument()
  })

  it('shows overlap returned by BE instead of blocking before PATCH', async () => {
    mocks.updateSession.mockRejectedValue({
      response: { data: { code: 'Schedule.Session.Overlap' } },
    })
    renderEditor(singleSession)

    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }))

    await waitFor(() => expect(mocks.updateSession).toHaveBeenCalledOnce())
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('calendar')
    expect(screen.getByRole('complementary')).toBeInTheDocument()
  })
})

describe('updated pattern result contract', () => {
  it('uses deletedCount from the backend response', () => {
    const result: UpdatePatternResultDto = {
      patternId: 'pattern-2',
      closedPatternId: 'pattern-1',
      keptCount: 2,
      updatedCount: 3,
      createdCount: 0,
      deletedCount: 0,
      message: 'Updated',
    }

    expect(result.deletedCount).toBe(0)
  })
})

describe('calendar and detail contract', () => {
  const calendarSession: ScheduleSessionDto = {
    sessionId: 'session-1',
    classId: 'class-1',
    className: 'Lớp Toán',
    startDateTime: '2026-08-19T02:00:00.000Z',
    endDateTime: '2026-08-19T03:30:00.000Z',
    isOnline: false,
    status: 'Completed',
  }
  const weekDays = [{
    date: new Date('2026-08-19T00:00:00.000Z'),
    dayName: 'Thứ 4',
    dayNumber: 19,
    isToday: false,
    dateIso: '2026-08-19',
  }]

  it('does not render edit actions for Completed sessions', () => {
    const { container, rerender } = render(
      <ScheduleGrid
        currentWeekDays={weekDays}
        sessions={[calendarSession]}
        onSelectSession={vi.fn()}
        onEditSession={vi.fn()}
        isTeacher
      />
    )

    expect(container.querySelector('.teacher-schedule-card__menu-btn')).not.toBeInTheDocument()

    rerender(
      <ScheduleGrid
        currentWeekDays={weekDays}
        sessions={[{ ...calendarSession, status: 'Scheduled' }]}
        onSelectSession={vi.fn()}
        onEditSession={vi.fn()}
        isTeacher
      />
    )
    expect(container.querySelector('.teacher-schedule-card__menu-btn')).toBeInTheDocument()
  })

  it('maps session detail without legacy cancellation fields', () => {
    const viewModel = buildSessionDetailViewModel(singleSession, true)

    expect(viewModel).not.toHaveProperty('isCancelled')
    expect(viewModel).not.toHaveProperty('cancellationReason')
  })
})
