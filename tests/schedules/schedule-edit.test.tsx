import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Modal } from 'antd'
import dayjs from 'dayjs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EditSessionModal } from '@/features/schedules/components/edit/EditSessionModal'
import { ScheduleGrid } from '@/features/schedules/components/calendar/ScheduleGrid'
import { buildSessionDetailViewModel } from '@/features/schedules/services/sessionDetailMapper'
import {
  formatPatternUpdateSuccess,
  formatScheduleSeriesSuccess,
} from '@/features/schedules/utils/patternUpdateResult.utils'
import type {
  SchedulePatternDetailDto,
  ScheduleSessionDetailDto,
  ScheduleSessionDto,
  UpdatePatternResultDto,
} from '@/features/schedules/types/schedule.types'

const mocks = vi.hoisted(() => ({
  updateSession: vi.fn(),
  updatePattern: vi.fn(),
  convertToRecurring: vi.fn(),
  patternQuery: {
    data: undefined as SchedulePatternDetailDto | undefined,
    isLoading: false,
    isError: false,
  },
  calendarSessions: [] as ScheduleSessionDto[],
}))

vi.mock('@/features/schedules/hooks/useSchedules', () => ({
  useSchedulePattern: () => mocks.patternQuery,
  // BE chạy thử sửa lịch lặp: mô phỏng một buổi được dời tới ngày hiệu lực với khung giờ mới.
  usePatternUpdatePreview: (
    _patternId: string | null,
    payload: { effectiveFrom?: string | null; startTime: string; endTime: string } | null,
  ) => ({
    data: payload
      ? {
          slots: [
            {
              sessionId: 'session-1',
              startDateTime: new Date(`${payload.effectiveFrom}T${payload.startTime}:00+07:00`).toISOString(),
              endDateTime: new Date(`${payload.effectiveFrom}T${payload.endTime}:00+07:00`).toISOString(),
            },
          ],
          affectedSessionIds: ['session-1'],
          keptCount: 0,
          updatedCount: 1,
          createdCount: 0,
          deletedCount: 0,
          conflictMessage: null,
        }
      : undefined,
  }),
  useScheduleCalendar: () => ({
    data: { sessions: mocks.calendarSessions },
    isLoading: false,
  }),
  useUpdateSessionMutation: () => ({
    isPending: false,
    mutateAsync: mocks.updateSession,
  }),
  useUpdatePatternMutation: () => ({
    isPending: false,
    mutateAsync: mocks.updatePattern,
  }),
  useConvertToRecurringMutation: () => ({
    isPending: false,
    mutateAsync: mocks.convertToRecurring,
  }),
}))

const singleSession: ScheduleSessionDetailDto = {
  assignments: [],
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
  assignments: [],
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
  onSuccess = vi.fn(),
  onDirtyChange?: (isDirty: boolean) => void
) {
  const onCalendarDraftChange = vi.fn()
  return {
    onSuccess,
    onCalendarDraftChange,
    ...render(
      <EditSessionModal
        open
        session={session}
        onClose={vi.fn()}
        onSuccess={onSuccess}
        onDirtyChange={onDirtyChange}
        onCalendarDraftChange={onCalendarDraftChange}
      />
    ),
  }
}

import * as ConfirmDialogModule from '@/shared/components/ConfirmDialog/ConfirmDialog'

function confirmImmediately() {
  return vi.spyOn(ConfirmDialogModule, 'confirmDialog').mockImplementation((options) => {
    void options.onConfirm?.()
    return Promise.resolve(true)
  })
}

describe('schedule session edit recurrence rules', () => {
  beforeEach(() => {
    mocks.updateSession.mockResolvedValue(singleSession)
    mocks.updatePattern.mockResolvedValue({ patternId: 'pattern-1' })
    mocks.patternQuery.data = pattern
    mocks.patternQuery.isLoading = false
    mocks.patternQuery.isError = false
    mocks.calendarSessions = []
  })

  it('keeps a session without a pattern on single edit by default', async () => {
    renderEditor(singleSession)

    expect(screen.getByLabelText('Chỉ buổi này')).toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }))

    await waitFor(() => expect(mocks.updateSession).toHaveBeenCalledOnce())
    expect(mocks.updatePattern).not.toHaveBeenCalled()
    expect(mocks.convertToRecurring).not.toHaveBeenCalled()
  })

  it('converts a session without a pattern into a recurring schedule', async () => {
    const result = {
      patternId: 'pattern-new',
      sourceSessionId: 'session-1',
      generatedSessionsCount: 4,
      message: 'Converted',
    }
    mocks.convertToRecurring.mockResolvedValue(result)
    confirmImmediately()
    const { onSuccess } = renderEditor(singleSession)

    fireEvent.click(screen.getByLabelText('Chuyển thành lịch lặp'))
    expect(screen.getByText(/Bắt đầu lặp từ 19\/08\/2026/i)).toBeInTheDocument()
    expect(screen.getByText(/Dự kiến tạo 4 buổi/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'T4' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }))

    await waitFor(() => expect(mocks.convertToRecurring).toHaveBeenCalledOnce())
    expect(mocks.convertToRecurring).toHaveBeenCalledWith({
      daysOfWeek: [3],
      startTime: '09:00',
      endTime: '10:30',
      startDate: '2026-08-19',
      repeatType: 'Occurrences',
      occurrences: 4,
      endDate: null,
      location: 'Phòng của buổi',
      meetingLink: 'https://meet.example.com/session',
    })
    expect(mocks.updatePattern).not.toHaveBeenCalled()
    expect(mocks.updateSession).not.toHaveBeenCalled()
    expect(onSuccess.mock.calls[0][1]).toBe(result)
  })

  it('moves the source session onto the first occurrence when converting onto a different weekday', () => {
    const { onCalendarDraftChange } = renderEditor(singleSession)

    fireEvent.click(screen.getByLabelText('Chuyển thành lịch lặp'))
    fireEvent.click(screen.getByRole('button', { name: 'T4' }))
    fireEvent.click(screen.getByRole('button', { name: 'T6' }))

    expect(screen.getByText(/Dự kiến tạo 4 buổi/i)).toBeInTheDocument()
    expect(screen.getByText(/sẽ được dời sang\s+Thứ 6,\s+21\/08\/2026/i)).toBeInTheDocument()
    const lastDraft = onCalendarDraftChange.mock.calls.at(-1)?.[0]
    expect(lastDraft?.slots.map((slot: { dateIso: string }) => slot.dateIso)).toEqual([
      '2026-08-21',
      '2026-08-28',
      '2026-09-04',
      '2026-09-11',
    ])
  })

  it('counts occurrences in total, not per weekday, when converting with several weekdays', () => {
    renderEditor(singleSession)

    fireEvent.click(screen.getByLabelText('Chuyển thành lịch lặp'))
    fireEvent.click(screen.getByRole('button', { name: 'T6' }))

    expect(screen.getByText(/Dự kiến tạo 4 buổi/i)).toBeInTheDocument()
    expect(screen.queryByText(/sẽ được dời sang/i)).not.toBeInTheDocument()
  })

  it('defaults a pattern session to single edit and replaces the opened weekday instead of adding one', async () => {
    confirmImmediately()
    renderEditor(recurringSession)

    expect(screen.getByLabelText('Chỉ buổi này')).toBeChecked()
    expect(screen.queryByText('Lặp đến')).not.toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Buổi này và các buổi sau'))
    expect(screen.getByText(/Áp dụng từ 19\/08\/2026/i)).toBeInTheDocument()
    // Số buổi lấy từ kết quả chạy thử của BE (mock trả 1 buổi), không tự tính ở FE.
    expect(screen.getByText(/Dự kiến ảnh hưởng 1 buổi/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'T2' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'T4' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'T3' }))
    expect(screen.getByRole('button', { name: 'T3' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'T2' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'T4' })).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }))

    await waitFor(() => expect(mocks.updatePattern).toHaveBeenCalledOnce())
    expect(mocks.updatePattern).toHaveBeenCalledWith({
      daysOfWeek: [1, 2],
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

  it('stays safe while mounted without a selected session, then opens normally', () => {
    const { rerender } = render(
      <EditSessionModal
        open={false}
        session={null}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />
    )

    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()

    rerender(
      <EditSessionModal
        open
        session={singleSession}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />
    )

    expect(screen.getByRole('complementary')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Lưu thay đổi/i })).toBeEnabled()
  })

  it('warns about a previewed overlap but still keeps save enabled', () => {
    mocks.calendarSessions = [{
      sessionId: 'other-session',
      classId: 'class-2',
      className: 'Lớp Anh',
      startDateTime: '2026-08-19T02:30:00.000Z',
      endDateTime: '2026-08-19T03:30:00.000Z',
      isOnline: false,
      status: 'Scheduled',
    }]
    renderEditor(recurringSession)

    fireEvent.click(screen.getByLabelText('Buổi này và các buổi sau'))

    expect(screen.getByText('Có lịch trùng với thời gian dự kiến')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Lưu thay đổi/i })).toBeEnabled()
  })

  it('shows and lets the teacher switch the recurrence end condition', () => {
    renderEditor(recurringSession)

    fireEvent.click(screen.getByLabelText('Buổi này và các buổi sau'))

    expect(screen.getByText('Còn 6 buổi')).toBeInTheDocument()
    expect(screen.getByLabelText('Số buổi còn lại')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Đến ngày'))

    expect(screen.getByLabelText('Lặp đến')).toBeInTheDocument()
  })

  it('keeps single-session editing available when pattern metadata fails', async () => {
    mocks.patternQuery.data = undefined
    mocks.patternQuery.isError = true
    renderEditor(recurringSession)

    fireEvent.click(screen.getByLabelText('Buổi này và các buổi sau'))
    expect(screen.getByRole('button', { name: /Lưu thay đổi/i })).toBeDisabled()

    fireEvent.click(screen.getByLabelText('Chỉ buổi này'))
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

  it('reports dirty state after a form change so the page can confirm before closing', async () => {
    const onDirtyChange = vi.fn()
    renderEditor(singleSession, vi.fn(), onDirtyChange)

    fireEvent.change(screen.getByLabelText('Địa chỉ / phòng học'), { target: { value: 'Phòng mới' } })

    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(true))
  })

  it('accepts a calendar slot in the same editor and reports the synchronized preview', async () => {
    const targetDate = dayjs().add(14, 'day').startOf('day')
    const onCalendarDraftChange = vi.fn()

    render(
      <EditSessionModal
        open
        session={singleSession}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
        calendarSlot={{ dateIso: targetDate.format('YYYY-MM-DD'), startHour: 14 }}
        onCalendarDraftChange={onCalendarDraftChange}
      />
    )

    await waitFor(() => expect(onCalendarDraftChange).toHaveBeenLastCalledWith({
      scope: 'single',
      slots: [{
        dateIso: targetDate.format('YYYY-MM-DD'),
        startMinutes: 14 * 60,
        endMinutes: 15 * 60 + 30,
      }],
    }))
    expect(screen.getByText('Hoặc chọn ngày và giờ mới trực tiếp trên lịch.')).toBeInTheDocument()
  })

  it('keeps the form-adjusted duration when selecting a new calendar slot', async () => {
    const targetDate = dayjs().add(14, 'day').startOf('day')
    const onCalendarDraftChange = vi.fn()
    const customDurationSession = {
      ...singleSession,
      endDateTime: new Date(`${targetDate.format('YYYY-MM-DD')}T05:30:00+07:00`).toISOString(),
      startDateTime: new Date(`${targetDate.format('YYYY-MM-DD')}T03:00:00+07:00`).toISOString(),
      sessionDurationMinutes: 90,
    }

    render(
      <EditSessionModal
        open
        session={customDurationSession}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
        calendarSlot={{ dateIso: targetDate.format('YYYY-MM-DD'), startHour: 7 }}
        onCalendarDraftChange={onCalendarDraftChange}
      />
    )

    await waitFor(() => expect(onCalendarDraftChange).toHaveBeenLastCalledWith({
      scope: 'single',
      slots: [{ dateIso: targetDate.format('YYYY-MM-DD'), startMinutes: 7 * 60, endMinutes: 9 * 60 + 30 }],
    }))
  })

  it('keeps calendar slot selection active for a recurring edit and previews every affected occurrence', async () => {
    const targetDate = dayjs().add(14, 'day').startOf('day')
    const onCalendarDraftChange = vi.fn()

    render(
      <EditSessionModal
        open
        session={recurringSession}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
        calendarSlot={{ dateIso: targetDate.format('YYYY-MM-DD'), startHour: 14 }}
        onCalendarDraftChange={onCalendarDraftChange}
      />
    )

    fireEvent.click(screen.getByLabelText('Buổi này và các buổi sau'))

    await waitFor(() => expect(onCalendarDraftChange).toHaveBeenLastCalledWith(expect.objectContaining({
      scope: 'pattern',
      slots: expect.arrayContaining([expect.objectContaining({
        startMinutes: 14 * 60,
        endMinutes: 15 * 60 + 30,
      })]),
    })))
    expect(screen.getByText(new RegExp(`Xem trước trên lịch: .*${targetDate.format('14:00')}–15:30`))).toBeInTheDocument()
  })

  it('confirms a date change and anchors success to the requested date', async () => {
    const sourceDate = dayjs().add(14, 'day').startOf('week').add(3, 'day')
    const targetDate = sourceDate.startOf('week').add(4, 'day')
    const futureSession = {
      ...singleSession,
      startDateTime: new Date(`${sourceDate.format('YYYY-MM-DD')}T09:00:00+07:00`).toISOString(),
      endDateTime: new Date(`${sourceDate.format('YYYY-MM-DD')}T10:30:00+07:00`).toISOString(),
    }
    const confirm = confirmImmediately()
    const onSuccess = vi.fn()
    mocks.updateSession.mockResolvedValue(futureSession)
    renderEditor(futureSession, onSuccess)

    fireEvent.click(screen.getByRole('button', { name: 'T5' }))
    expect(screen.getByText(`Đã chọn: Thứ 5, ${targetDate.format('DD/MM/YYYY')}. Pill chỉ đổi thứ trong tuần của ngày này.`)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }))

    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Xác nhận đổi ngày học',
    }))
    await waitFor(() => expect(mocks.updateSession).toHaveBeenCalledOnce())
    expect(mocks.updateSession).toHaveBeenCalledWith(expect.objectContaining({
      startDateTime: new Date(`${targetDate.format('YYYY-MM-DD')}T09:00:00+07:00`).toISOString(),
    }))
    expect(onSuccess).toHaveBeenCalledOnce()
    expect(onSuccess.mock.calls[0][0].format('YYYY-MM-DD')).toBe(targetDate.format('YYYY-MM-DD'))
  })

  it('shows SequenceLocked from BE and keeps the editor open', async () => {
    mocks.updateSession.mockRejectedValue({
      response: { data: { code: 'Schedule.Session.SequenceLocked' } },
    })
    renderEditor(singleSession)

    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }))

    expect(await screen.findByText('Không thể đổi lịch vì trong khoảng di chuyển có buổi đã bắt đầu hoặc đã hoàn thành.')).toBeInTheDocument()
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

  it('rechecks the current Vietnam time at submit and rejects a slot that just became past', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      vi.setSystemTime(new Date('2026-08-24T16:00:00.000Z'))
      const todaySession: ScheduleSessionDetailDto = {
        assignments: [],
        ...singleSession,
        startDateTime: '2026-08-24T16:15:00.000Z',
        endDateTime: '2026-08-24T17:45:00.000Z',
      }
      renderEditor(todaySession)

      vi.setSystemTime(new Date('2026-08-24T16:16:00.000Z'))
      fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/i }))

      expect(await screen.findByText('Không thể chuyển buổi học về thời điểm đã qua. Vui lòng chọn ngày và giờ khác.')).toBeInTheDocument()
      expect(mocks.updateSession).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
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

  it('formats only non-zero pattern update counts for the success toast', () => {
    expect(formatPatternUpdateSuccess({
      patternId: 'pattern-2',
      keptCount: 2,
      updatedCount: 6,
      createdCount: 0,
      deletedCount: 0,
      message: 'Updated',
    })).toBe('Đã cập nhật 6 buổi. 2 buổi được giữ nguyên.')
  })

  it('formats a convert-to-recurring result for the success toast', () => {
    expect(formatScheduleSeriesSuccess({
      patternId: 'pattern-new',
      sourceSessionId: 'session-1',
      generatedSessionsCount: 5,
      message: 'Converted',
    })).toBe('Đã chuyển thành lịch lặp với 5 buổi.')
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

  it('shows a movable preview and reports the selected destination slot without saving', () => {
    const tomorrow = dayjs().add(1, 'day').startOf('day')
    const moveSession: ScheduleSessionDto = {
      ...calendarSession,
      status: 'Scheduled',
      startDateTime: new Date(`${tomorrow.format('YYYY-MM-DD')}T09:00:00+07:00`).toISOString(),
      endDateTime: new Date(`${tomorrow.format('YYYY-MM-DD')}T10:30:00+07:00`).toISOString(),
    }
    const onMoveSlotClick = vi.fn()
    const moveWeekDay = [{
      date: tomorrow.toDate(),
      dayName: 'Ngày mai',
      dayNumber: tomorrow.date(),
      isToday: false,
      dateIso: tomorrow.format('YYYY-MM-DD'),
    }]

    render(
      <ScheduleGrid
        currentWeekDays={moveWeekDay}
        sessions={[moveSession]}
        onSelectSession={vi.fn()}
        isTeacher
        isMoveMode
        movingSessionId={moveSession.sessionId}
        moveScope="single"
        movePreviews={[{ dateIso: tomorrow.format('YYYY-MM-DD'), startMinutes: 7 * 60, endMinutes: 8 * 60 + 30 }]}
        onMoveSlotClick={onMoveSlotClick}
      />
    )

    expect(screen.getByLabelText('Vị trí dời lịch dự kiến')).toBeInTheDocument()
    expect(screen.getByText('07:00–08:30')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Dời lịch đến Ngày mai lúc 7:00/i }))
    expect(onMoveSlotClick).toHaveBeenCalledWith(tomorrow.format('YYYY-MM-DD'), 7)
  })

  it('maps an active session without cancellation state', () => {
    const viewModel = buildSessionDetailViewModel(singleSession, true)

    expect(viewModel.isCancelled).toBe(false)
    expect(viewModel.cancellationReason).toBeNull()
  })
})
