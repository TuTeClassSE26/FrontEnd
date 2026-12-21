import { fireEvent, render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import dayjs from 'dayjs'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { collectedTuitionPoint, money } from '@/features/tuition/utils/tuitionPresentation'
import TeacherDashboardPage from '@/features/classes/pages/TeacherDashboardPage'

const query = (data: unknown, overrides: Record<string, unknown> = {}) => ({
  data,
  isLoading: false,
  isError: false,
  isSuccess: true,
  refetch: vi.fn(),
  ...overrides,
})

const hooks = vi.hoisted(() => ({
  classes: vi.fn(),
  stats: vi.fn(),
  calendar: vi.fn(),
  tuition: vi.fn(),
}))

vi.mock('@/features/classes/hooks/useTeacherClasses', () => ({ useTeacherClasses: () => hooks.classes() }))
vi.mock('@/features/schedules', () => ({
  useTeacherSessionStats: (start: string, end: string) => hooks.stats(start, end),
  useScheduleCalendar: () => hooks.calendar(),
}))
vi.mock('@/features/tuition', () => ({
  useTeacherTuitionInvoices: () => hooks.tuition(),
  collectedTuitionPoint,
  money,
}))
vi.mock('@/features/assignments', () => ({
  assignmentQueryKeys: { teacherList: (classId: string) => ['assignments', 'teacher', classId] },
  assignmentsApi: {
    getTeacherAssignments: async (classId: string) => classId === 'c-1'
      ? [{ status: 'PUBLISHED', needsGradingCount: 5 }, { status: 'DRAFT', needsGradingCount: 9 }]
      : [],
  },
}))
const attendanceSheet = vi.hoisted(() => vi.fn())
vi.mock('@/features/attendance', () => ({
  attendanceApi: { sheet: (id: string) => attendanceSheet(id) },
  attendanceKeys: { sheet: (id: string) => ['schedules', 'attendance', 'teacher', id] },
}))
vi.mock('@/features/profile', () => ({ useProfileDetails: () => ({ data: { fullName: 'Nguyễn Văn An' } }) }))
// Biểu đồ recharts cần kích thước thật; ở jsdom chỉ kiểm tra phần còn lại của trang.
vi.mock('recharts', async importOriginal => {
  const actual = await importOriginal<typeof import('recharts')>()
  return { ...actual, ResponsiveContainer: () => <div data-testid="chart" /> }
})

const NOW = dayjs('2026-12-06T14:51:00')

const classes = [
  { classId: 'c-1', className: 'Toán 9B', studentCount: 28, status: 'Active', pendingApprovalCount: 0 },
  { classId: 'c-2', className: 'Toán 8A', studentCount: 22, status: 'Active', pendingApprovalCount: 2 },
  { classId: 'c-3', className: 'Toán 9 – Ôn hè', studentCount: 18, status: 'Completed', pendingApprovalCount: 0 },
]

const statsClass = (classId: string, className: string, status: string, range: [number, number, number]) => ({
  classId, className, subjectName: 'Toán', status, courseTotal: 40, courseTaught: 12,
  rangeTotal: range[0] + range[1], rangeTaught: range[0], rangeUpcoming: range[1], rangeCancelled: range[2],
})

const stats = {
  dateRange: { startDate: '', endDate: '' },
  summary: {},
  classes: [
    statsClass('c-1', 'Toán 9B', 'Active', [4, 8, 1]),
    statsClass('c-2', 'Toán 8A', 'Active', [3, 5, 0]),
    statsClass('c-3', 'Toán 9 – Ôn hè', 'Completed', [0, 0, 0]),
    statsClass('c-4', 'Toán 7 (mới)', 'Draft', [0, 0, 0]),
  ],
}

const invoice = (overrides: Record<string, unknown>) => ({
  invoiceId: Math.random().toString(36), classId: 'c-1', className: 'Toán 9B', studentId: 's', studentName: 'HS',
  amount: 1_000_000, status: 'Unpaid', isOverdue: false, dueDate: '2026-12-20T00:00:00Z', month: 12, year: 2026,
  periodMonths: 1, payments: [], ...overrides,
})

const sessions = [
  { sessionId: 's-1', classId: 'c-1', className: 'Toán 9B', startDateTime: dayjs('2026-12-06T08:00').toISOString(), endDateTime: dayjs('2026-12-06T09:30').toISOString(), isOnline: false, locationDisplay: 'P.201', status: 'Scheduled' },
  { sessionId: 's-2', classId: 'c-2', className: 'Toán 8A', startDateTime: dayjs('2026-12-06T15:30').toISOString(), endDateTime: dayjs('2026-12-06T17:00').toISOString(), isOnline: true, status: 'Scheduled' },
  { sessionId: 's-3', classId: 'c-1', className: 'Toán 9B', startDateTime: dayjs('2026-12-08T18:00').toISOString(), endDateTime: dayjs('2026-12-08T19:30').toISOString(), isOnline: false, locationDisplay: 'P.201', status: 'Cancelled' },
]

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname + location.search}</output>
}

function renderPage(url = '/teacher/dashboard') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="*" element={<><TeacherDashboardPage /><LocationProbe /></>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('teacher dashboard page', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW.toDate())
    hooks.classes.mockReturnValue(query(classes))
    hooks.stats.mockReturnValue(query(stats))
    hooks.calendar.mockReturnValue(query({ sessions }))
    hooks.tuition.mockReturnValue(query([
      invoice({ status: 'Paid', amount: 3_000_000, payments: [{ status: 'Confirmed', reviewedAt: '2026-12-02T02:00:00Z' }] }),
      invoice({ isOverdue: true, amount: 1_600_000, dueDate: dayjs('2026-10-26T14:51').toISOString() }),
      invoice({ status: 'Pending', classId: 'c-2', className: 'Toán 8A', amount: 1_400_000 }),
    ]))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('hiện lời chào, KPI, lịch 7 ngày và việc cần xử lý theo mức khẩn cấp', async () => {
    renderPage()

    expect(screen.getByRole('heading', { name: /Xin chào, An/ })).toBeInTheDocument()
    expect(screen.getByText(/Chủ Nhật, 06\/12\/2026/)).toBeInTheDocument()
    expect(screen.getByText('15:30')).toBeInTheDocument()

    // Đang lọc tất cả lớp thì ô này không bấm được.
    expect(screen.getByText('Học phí quá hạn').closest('a')).toBeNull()
    expect(screen.getByText('1 hóa đơn · 1 lớp · lâu nhất 41 ngày')).toBeInTheDocument()
    expect(screen.getByText(/Đạt 50%/)).toBeInTheDocument()

    await screen.findByText('5 bài chờ chấm')
    const taskItems = screen.getAllByText(/hóa đơn quá hạn|thanh toán chờ xác nhận|bài chờ chấm|yêu cầu vào lớp/)
    expect(taskItems.map(item => item.textContent?.replace(/ · .*/, ''))).toEqual([
      '1 hóa đơn quá hạn',
      '1 thanh toán chờ xác nhận',
      '5 bài chờ chấm',
      '2 yêu cầu vào lớp',
    ])

    const today = screen.getByText(/^Hôm nay 06\/12/).closest('.tdash-day') as HTMLElement
    expect(within(today).getByText(/Buổi kế tiếp/)).toBeInTheDocument()
    expect(within(today).getByText('Đã dạy')).toBeInTheDocument()
    expect(screen.getByText('Đã hủy', { selector: '.tdash-session__tag' })).toBeInTheDocument()
  })

  it('đưa lớp có vấn đề lên đầu bảng và mở trang lớp khi bấm dòng', async () => {
    renderPage()
    await screen.findByText('5 bài chờ chấm')

    const table = screen.getByRole('table')
    const names = within(table).getAllByRole('row').slice(1).map(row => row.querySelector('.tdash-class strong')?.textContent)
    expect(names).toEqual(['Toán 9B', 'Toán 8A', 'Toán 7 (mới)', 'Toán 9 – Ôn hè'])

    fireEvent.click(within(table).getByText('Toán 8A'))
    expect(screen.getByTestId('location')).toHaveTextContent('/classes?classId=c-2')
  })

  it('lọc toàn trang theo một lớp', async () => {
    renderPage()
    await screen.findByText('5 bài chờ chấm')

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Chọn lớp' }))
    fireEvent.click(await screen.findByTitle('Toán 8A'))

    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('row').slice(1)).toHaveLength(1)
    expect(screen.queryByText('5 bài chờ chấm')).not.toBeInTheDocument()
    expect(screen.getByText('2 yêu cầu vào lớp')).toBeInTheDocument()
  })

  it('một khối lỗi không làm trống cả trang', () => {
    hooks.tuition.mockReturnValue(query(undefined, { isError: true, isSuccess: false }))
    hooks.calendar.mockReturnValue(query(undefined, { isError: true, isSuccess: false }))
    renderPage()

    expect(screen.getByText('Không tải được lịch dạy')).toBeInTheDocument()
    expect(screen.getByText('Không tải được học phí')).toBeInTheDocument()
    expect(screen.getByText(/Chưa tải được học phí/)).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getByText('Toán 9B')).toBeInTheDocument()
  })

  it('bấm ô sĩ số / học phí mở đúng trang của lớp, không kích hoạt bấm cả dòng', async () => {
    renderPage()
    await screen.findByText('5 bài chờ chấm')

    fireEvent.click(screen.getByRole('button', { name: 'Xem danh sách học sinh lớp Toán 9B' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/classes/students?classId=c-1')
  })

  it('bấm ô học phí mở trang học phí lớp đó', async () => {
    renderPage()
    await screen.findByText('5 bài chờ chấm')

    fireEvent.click(screen.getByRole('button', { name: 'Mở trang học phí lớp Toán 8A' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/teacher/tuition?classId=c-2')
  })

  it('lọc một lớp thì ô học phí quá hạn mở trang học phí lớp đó', () => {
    renderPage('/teacher/dashboard?classId=c-1')

    expect(screen.getByText('Học phí quá hạn').closest('a')).toHaveAttribute('href', '/teacher/tuition?classId=c-1')
  })

  it.each([
    [/1 quá hạn nộp học phí/, '/teacher/tuition?classId=c-1'],
    [/5 chờ chấm/, '/teacher/assignments?classId=c-1'],
  ])('bấm nhãn %s trong cột Cần xử lý mở đúng trang của lớp', async (label, path) => {
    renderPage()
    await screen.findByText('5 bài chờ chấm')

    fireEvent.click(within(screen.getByRole('table')).getByRole('button', { name: label }))
    expect(screen.getByTestId('location')).toHaveTextContent(path)
  })

  it('bấm ô "Ổn" không chuyển trang', async () => {
    renderPage()
    await screen.findByText('5 bài chờ chấm')

    fireEvent.click(within(screen.getByRole('table')).getAllByText('Ổn')[0])
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/teacher\/dashboard$/)
  })

  it('bấm ô buổi mở popup danh sách buổi, mở rộng buổi đã dạy để xem điểm danh', async () => {
    attendanceSheet.mockResolvedValue({
      sessionId: 's-1',
      hasOpened: true,
      students: [
        { studentId: 'a', fullName: 'Nguyễn An', studentCode: null, status: 'Present', checkedAt: null },
        { studentId: 'b', fullName: 'Trần Bình', studentCode: null, status: 'Absent', checkedAt: null },
        { studentId: 'c', fullName: 'Lê Chi', studentCode: null, status: 'Present', checkedAt: null },
      ],
    })
    renderPage()
    await screen.findByText('5 bài chờ chấm')

    fireEvent.click(screen.getByRole('button', { name: 'Xem danh sách buổi học và điểm danh lớp Toán 9B' }))
    const dialog = await screen.findByRole('dialog')
    expect(screen.getByTestId('location')).toHaveTextContent('/teacher/dashboard')
    expect(within(dialog).getByText('Buổi học · Toán 9B · tháng 12')).toBeInTheDocument()

    const headers = within(dialog).getAllByText(/^(Chủ Nhật|Thứ Ba), /).map(item => item.textContent)
    expect(headers).toEqual(['Thứ Ba, 08/12/2026', 'Chủ Nhật, 06/12/2026'])
    expect(within(dialog).getByText('Đã hủy')).toBeInTheDocument()
    expect(attendanceSheet).not.toHaveBeenCalled()

    fireEvent.click(within(dialog).getByText('Chủ Nhật, 06/12/2026'))
    expect(await within(dialog).findByText('Có mặt (2)')).toBeInTheDocument()
    expect(within(dialog).getByText('Vắng (1)')).toBeInTheDocument()
    expect(within(dialog).getByText('Trần Bình')).toBeInTheDocument()
    expect(attendanceSheet).toHaveBeenCalledWith('s-1')

    // Buổi đã hủy không mở rộng được.
    fireEvent.click(within(dialog).getByText('Thứ Ba, 08/12/2026'))
    expect(attendanceSheet).toHaveBeenCalledTimes(1)
  })

  it('đọc bộ lọc từ URL (kỳ + lớp)', async () => {
    renderPage('/teacher/dashboard?mode=year&at=2026-12-06&classId=c-2')
    await screen.findByText('2 yêu cầu vào lớp')

    expect(hooks.stats).toHaveBeenLastCalledWith(dayjs('2026-01-01').toISOString(), dayjs('2027-01-01').toISOString())
    expect(within(screen.getByRole('table')).getAllByRole('row').slice(1)).toHaveLength(1)
    expect(screen.getByText('Buổi học · năm 2026')).toBeInTheDocument()
  })

  it('đổi bộ lọc thì ghi vào URL và sessionStorage', async () => {
    renderPage()
    await screen.findByText('5 bài chờ chấm')
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/teacher\/dashboard$/)

    fireEvent.click(screen.getByText('Năm'))
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Chọn lớp' }))
    fireEvent.click(await screen.findByTitle('Toán 8A'))

    expect(screen.getByTestId('location')).toHaveTextContent('/teacher/dashboard?mode=year&at=2026-12-06&classId=c-2')
    expect(window.sessionStorage.getItem('tuteclass.teacherDashboard.filter')).toBe('mode=year&at=2026-12-06&classId=c-2')
  })

  it('mở dashboard không có query thì lấy lại bộ lọc đã lưu trong tab', async () => {
    window.sessionStorage.setItem('tuteclass.teacherDashboard.filter', 'mode=week&at=2026-12-02&classId=c-1')
    renderPage()
    await screen.findByText('5 bài chờ chấm')

    expect(screen.getByTestId('location')).toHaveTextContent('/teacher/dashboard?mode=week&at=2026-12-02&classId=c-1')
    expect(hooks.stats).toHaveBeenLastCalledWith(dayjs('2026-11-30').toISOString(), dayjs('2026-12-07').toISOString())
    expect(within(screen.getByRole('table')).getAllByRole('row').slice(1)).toHaveLength(1)
  })
})
