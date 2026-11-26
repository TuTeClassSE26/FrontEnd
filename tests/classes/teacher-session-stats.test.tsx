import { fireEvent, render, screen, within } from '@testing-library/react'
import dayjs from 'dayjs'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TeacherSessionStatsPanel } from '@/features/classes/components/dashboard/TeacherSessionStatsPanel'
import { sessionStatsRange, startOfMondayWeek } from '@/features/classes/utils/sessionStatsRange'

const statsHook = vi.fn()

vi.mock('@/features/schedules', () => ({
  useTeacherSessionStats: (start: string, end: string) => statsHook(start, end),
}))

const stats = {
  dateRange: { startDate: '', endDate: '' },
  summary: {
    classCount: 2,
    activeClassCount: 1,
    completedClassCount: 1,
    draftClassCount: 0,
    archivedClassCount: 0,
    rangeTotal: 7,
    rangeTaught: 4,
    rangeUpcoming: 3,
    rangeCancelled: 1,
  },
  classes: [
    {
      classId: 'c-1', className: 'Toán 9A', subjectName: 'Toán', status: 'Active',
      courseTotal: 24, courseTaught: 12, rangeTotal: 7, rangeTaught: 4, rangeUpcoming: 3, rangeCancelled: 1,
    },
    {
      classId: 'c-2', className: 'Lý 8B', subjectName: 'Lý', status: 'Completed',
      courseTotal: 10, courseTaught: 10, rangeTotal: 0, rangeTaught: 0, rangeUpcoming: 0, rangeCancelled: 0,
    },
  ],
}

describe('session stats range', () => {
  it('starts weeks on Monday and ends them exclusively the next Monday', () => {
    const sunday = dayjs('2026-11-29T15:00:00')
    expect(startOfMondayWeek(sunday).format('YYYY-MM-DD')).toBe('2026-11-23')
    const range = sessionStatsRange('week', sunday)
    expect(dayjs(range.start).format('YYYY-MM-DD HH:mm')).toBe('2026-11-23 00:00')
    expect(dayjs(range.end).format('YYYY-MM-DD HH:mm')).toBe('2026-11-30 00:00')
    expect(range.label).toBe('Tuần 23/11 – 29/11/2026')
  })

  it('covers the whole month, the whole year and an inclusive custom range', () => {
    const anchor = dayjs('2026-02-14T10:00:00')
    const month = sessionStatsRange('month', anchor)
    expect(dayjs(month.start).format('YYYY-MM-DD')).toBe('2026-02-01')
    expect(dayjs(month.end).format('YYYY-MM-DD')).toBe('2026-03-01')
    expect(month.label).toBe('Tháng 02/2026')

    const year = sessionStatsRange('year', anchor)
    expect(dayjs(year.start).format('YYYY-MM-DD')).toBe('2026-01-01')
    expect(dayjs(year.end).format('YYYY-MM-DD')).toBe('2027-01-01')

    const custom = sessionStatsRange('custom', anchor, [dayjs('2026-03-10'), dayjs('2026-03-05')])
    expect(dayjs(custom.start).format('YYYY-MM-DD')).toBe('2026-03-05')
    expect(dayjs(custom.end).format('YYYY-MM-DD')).toBe('2026-03-11')
    expect(custom.label).toBe('05/03/2026 – 10/03/2026')
  })
})

describe('teacher session stats panel', () => {
  beforeEach(() => {
    statsHook.mockReset()
    statsHook.mockReturnValue({ data: stats, isLoading: false, isError: false, refetch: vi.fn() })
  })

  it('shows class statuses, range totals and course progress per class', () => {
    render(<MemoryRouter><TeacherSessionStatsPanel /></MemoryRouter>)

    expect(screen.getByText('Đang dạy 1 · Đã kết thúc 1')).toBeInTheDocument()
    const cards = screen.getByText('Buổi trong khoảng').closest('div')!
    expect(within(cards).getByText('7')).toBeInTheDocument()
    expect(within(cards).getByText('4')).toBeInTheDocument()
    const mathRow = screen.getByText('Toán 9A').closest('tr')!
    expect(within(mathRow).getByText('Đang dạy')).toBeInTheDocument()
    expect(within(mathRow).getByText('Đã dạy 12/24')).toBeInTheDocument()
    const physicsRow = screen.getByText('Lý 8B').closest('tr')!
    expect(within(physicsRow).getByText('Đã kết thúc')).toBeInTheDocument()
    expect(within(physicsRow).getByText('Đã dạy 10/10')).toBeInTheDocument()
  })

  it('requests the current month first and the current year after switching mode', async () => {
    render(<MemoryRouter><TeacherSessionStatsPanel /></MemoryRouter>)

    const [firstStart, firstEnd] = statsHook.mock.calls[0]
    expect(dayjs(firstStart).isSame(dayjs().startOf('month'))).toBe(true)
    expect(dayjs(firstEnd).isSame(dayjs().startOf('month').add(1, 'month'))).toBe(true)

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Chế độ thống kê' }))
    fireEvent.click(await screen.findByText('Theo năm'))

    const [start, end] = statsHook.mock.calls.at(-1)!
    expect(dayjs(start).isSame(dayjs().startOf('year'))).toBe(true)
    expect(dayjs(end).isSame(dayjs().startOf('year').add(1, 'year'))).toBe(true)
    expect(screen.getByText(`Năm ${dayjs().format('YYYY')}`)).toBeInTheDocument()
  })

  it('lets the teacher pick a start and an end date, starting from the period being viewed', async () => {
    render(<MemoryRouter><TeacherSessionStatsPanel /></MemoryRouter>)
    const callsBefore = statsHook.mock.calls.length

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Chế độ thống kê' }))
    fireEvent.click(await screen.findByText('Khoảng thời gian'))

    const monthStart = dayjs().startOf('month')
    const monthEnd = monthStart.add(1, 'month').subtract(1, 'day')
    expect(screen.getByLabelText('Từ ngày')).toHaveValue(monthStart.format('DD/MM/YYYY'))
    expect(screen.getByLabelText('Đến ngày')).toHaveValue(monthEnd.format('DD/MM/YYYY'))
    const [start, end] = statsHook.mock.calls.at(-1)!
    expect(statsHook.mock.calls.length).toBeGreaterThan(callsBefore)
    expect(dayjs(start).isSame(monthStart)).toBe(true)
    expect(dayjs(end).isSame(monthStart.add(1, 'month'))).toBe(true)
    expect(screen.getByText(`${monthStart.format('DD/MM/YYYY')} – ${monthEnd.format('DD/MM/YYYY')}`)).toBeInTheDocument()
  })

  it('offers a retry when the statistics cannot be loaded', () => {
    const refetch = vi.fn()
    statsHook.mockReturnValue({ data: undefined, isLoading: false, isError: true, refetch })
    render(<MemoryRouter><TeacherSessionStatsPanel /></MemoryRouter>)

    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(refetch).toHaveBeenCalled()
  })
})
