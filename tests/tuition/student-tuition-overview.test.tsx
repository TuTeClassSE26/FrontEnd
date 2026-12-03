import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StudentTuitionOverview } from '@/features/tuition/components/StudentTuitionOverview'
import type { TuitionInvoice } from '@/features/tuition/types/tuition.types'
import { tuitionApi } from '@/features/tuition/api/tuition.api'

vi.mock('@/features/tuition/api/tuition.api', () => ({ tuitionApi: { list: vi.fn(), checkout: vi.fn(), action: vi.fn() } }))
vi.mock('@/services/realtime/appHubConnection', () => ({ subscribeTuitionChanged: () => () => {}, subscribeAppHubStarted: () => () => {} }))
vi.mock('recharts', () => ({ ResponsiveContainer: () => null, BarChart: () => null, Bar: () => null, CartesianGrid: () => null, Tooltip: () => null, XAxis: () => null, YAxis: () => null }))

function invoice(overrides: Partial<TuitionInvoice>): TuitionInvoice {
  return {
    invoiceId: 'i', classId: 'math', className: 'Toán 9A', studentId: 's', studentName: 'Minh Anh',
    month: 10, year: 2026, periodMonths: 1, amount: 800000, dueDate: '2026-11-10T16:59:59Z',
    status: 'Unpaid', isOverdue: false, feeType: 'Monthly', unitAmount: 800000, units: 1, payments: [],
    ...overrides,
  }
}

const invoices: TuitionInvoice[] = [
  invoice({ invoiceId: 'paid', month: 8, status: 'Paid', dueDate: '2026-09-10T16:59:59Z',
    payments: [{ paymentId: 'p', paymentMethod: 'BankTransfer', status: 'Confirmed', reportedAt: '2026-09-05T02:00:00Z', reviewedAt: '2026-09-06T02:00:00Z' } as TuitionInvoice['payments'][number]] }),
  invoice({ invoiceId: 'soon', month: 10, dueDate: '2026-11-10T16:59:59Z' }),
  invoice({ invoiceId: 'late', month: 9, dueDate: '2026-10-10T16:59:59Z', isOverdue: true }),
  invoice({ invoiceId: 'reported', classId: 'english', className: 'Anh giao tiếp', amount: 600000, status: 'Pending' }),
  invoice({ invoiceId: 'draft', classId: 'english', className: 'Anh giao tiếp', month: 11, amount: 150000, status: 'Draft', dueDate: '0001-01-01T00:00:00' }),
]

function mount(classId: string | null = null) {
  const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={cache}>
      <StudentTuitionOverview classId={classId} />
    </QueryClientProvider>,
  )
}

function figure(label: string) {
  return screen.getByText(label, { selector: 'small' }).closest('article') as HTMLElement
}

describe('student tuition page', () => {
  beforeEach(() => {
    vi.mocked(tuitionApi.list).mockReset()
    vi.mocked(tuitionApi.list).mockResolvedValue(invoices)
    vi.mocked(tuitionApi.checkout).mockReset()
    vi.mocked(tuitionApi.checkout).mockResolvedValue({ invoiceId: 'late', bankBin: '970436', bankName: 'Vietcombank', accountNumber: '0012345678', accountHolder: 'NGUYEN VAN A', amount: 800000, transferContent: 'Toan9A-T09', qrUrl: 'https://img.vietqr.io/x.png' })
  })

  it('totals what is owed, overdue and paid from the real invoices', async () => {
    mount()

    expect(await screen.findByRole('heading', { name: 'Cần thanh toán' })).toBeInTheDocument()
    expect(tuitionApi.list).toHaveBeenCalledWith()
    expect(within(figure('Cần đóng')).getByText('1.600.000đ')).toBeInTheDocument()
    expect(within(figure('Cần đóng')).getByText(/2 khoản · hạn gần nhất 10\/11\/2026/)).toBeInTheDocument()
    expect(figure('Quá hạn')).toHaveClass('is-danger')
    expect(within(figure('Quá hạn')).getByText('800.000đ')).toBeInTheDocument()
    expect(within(figure('Đã đóng')).getByText('800.000đ')).toBeInTheDocument()
    expect(within(figure('Đã đóng')).getByText('1 khoản đang chờ giáo viên xác nhận')).toBeInTheDocument()
    expect(screen.getByText(/Có 1 khoản tạm tính \(150\.000đ\) chưa phát hành/)).toBeInTheDocument()
  })

  it('lists overdue debt first and offers payment only for unpaid invoices', async () => {
    mount()

    const items = (await screen.findAllByRole('listitem')).filter(item => item.closest('.student-tuition-due-list'))
    expect(items.map(item => item.querySelector('span')?.textContent)).toEqual(['Tháng 9/2026', 'Tháng 10/2026', 'Tháng 10/2026'])
    expect(items[0]).toHaveClass('is-overdue')
    expect(within(items[0]).getByText(/Quá hạn 10\/10\/2026/)).toBeInTheDocument()
    expect(within(items[2]).getByText('Chờ giáo viên xác nhận')).toBeInTheDocument()
    expect(within(items[2]).getByRole('button', { name: 'Xem' })).toBeInTheDocument()

    fireEvent.click(within(items[0]).getByRole('button', { name: 'Thanh toán' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Học phí Toán 9A')).toBeInTheDocument()
    expect(within(dialog).getByText('Tháng 9/2026')).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Mở VietQR' }))
    await waitFor(() => expect(vi.mocked(tuitionApi.checkout).mock.calls[0]?.[0]).toBe('late'))
    expect(await within(dialog).findByAltText('Mã VietQR chuyển khoản học phí')).toBeInTheDocument()
  })

  it('shows only the selected class from the URL', async () => {
    mount('english')

    await screen.findByRole('heading', { name: 'Cần thanh toán' })
    expect(within(figure('Cần đóng')).getByText('0đ')).toBeInTheDocument()
    expect(screen.getByRole('table')).not.toHaveTextContent('Toán 9A')
    expect(screen.getByRole('table')).toHaveTextContent('Chưa phát hành')
    expect(screen.getByRole('table')).toHaveTextContent('Tạm tính')
  })

  it('filters the invoice table by status', async () => {
    mount()
    await screen.findByRole('heading', { name: 'Hóa đơn' })

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Trạng thái học phí' }))
    fireEvent.click(await screen.findByTitle('Quá hạn'))

    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toHaveTextContent('Tháng 9/2026')
  })

  it('says so when nothing is owed', async () => {
    vi.mocked(tuitionApi.list).mockResolvedValue([])
    mount()

    expect(await screen.findByText(/Bạn không có khoản học phí nào cần đóng/)).toBeInTheDocument()
    expect(screen.getByText('Chưa phát sinh học phí')).toBeInTheDocument()
    expect(screen.getByText('Không có khoản học phí nào đến hạn trong khoảng này.')).toBeInTheDocument()
  })

  it('limits the chart summary and the invoice table to the chosen month but keeps every debt above', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-10-20T03:00:00Z'))
    try {
      mount()
      await screen.findByRole('heading', { name: 'Học phí theo thời gian' })
      expect(screen.getByText(/Tất cả thời gian · Tính theo hạn nộp · Phải đóng 3\.000\.000đ · Đã đóng 800\.000đ/)).toBeInTheDocument()

      fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Lọc thời gian' }))
      fireEvent.click(await screen.findByTitle('Theo tháng'))

      expect(await screen.findByText(/Tháng 10\/2026 · Tính theo hạn nộp · Phải đóng 800\.000đ · Đã đóng 0đ/)).toBeInTheDocument()
      const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1)
      expect(rows).toHaveLength(1)
      expect(rows[0]).toHaveTextContent('Tháng 9/2026')
      expect(within(figure('Cần đóng')).getByText('1.600.000đ')).toBeInTheDocument()
      expect(screen.getAllByRole('button', { name: 'Thanh toán' }).length).toBeGreaterThanOrEqual(2)
    } finally {
      vi.useRealTimers()
    }
  })
})
