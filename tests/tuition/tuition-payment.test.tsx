import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StudentTuitionCard } from '@/features/tuition/components/StudentTuitionCard'
import { TeacherTuitionPanel } from '@/features/tuition/components/TeacherTuitionPanel'
import type { TuitionInvoice } from '@/features/tuition/types/tuition.types'
import { tuitionApi } from '@/features/tuition/api/tuition.api'

// antd's static toasts close on a 3 s timer outside the rendered tree, so `cleanup()` leaves them open; the timer then
// fires after this file's jsdom is torn down ("window is not defined") when CI reuses the worker. No test reads them.
vi.mock('antd', async (importOriginal) => ({
  ...(await importOriginal<typeof import('antd')>()),
  message: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn(), loading: vi.fn(), open: vi.fn(), destroy: vi.fn() },
}))
vi.mock('@/features/tuition/api/tuition.api', () => ({ tuitionApi: { list: vi.fn(), checkout: vi.fn(), action: vi.fn(), dates: vi.fn(), previewDates: vi.fn(), saveDates: vi.fn() } }))
vi.mock('@/features/classes/hooks/useClassSettingsQueries', () => ({ useClassSettingsQuery: () => ({ data: { feeType: 'Monthly', feeAmount: 500000, settings: { tuitionCycleMonths: 1 } } }) }))
vi.mock('@/services/realtime/appHubConnection', () => ({ subscribeTuitionChanged: () => () => {}, subscribeAppHubStarted: () => () => {} }))
vi.mock('recharts', () => ({ ResponsiveContainer: () => null, BarChart: () => null, Bar: () => null, Area: () => null, AreaChart: () => null, Cell: () => null, CartesianGrid: () => null, Tooltip: () => null, XAxis: () => null, YAxis: () => null }))
vi.mock('@/features/classes/api/classStudents.api', () => ({ teacherStudentListApi: { getStudents: async () => ({ items: [] }) } }))

const base: TuitionInvoice = { invoiceId: 'invoice-1', classId: 'class-1', className: 'Anh giao tiếp', studentId: 'student-1', studentName: 'Nguyễn Minh Anh', month: 10, year: 2026, periodMonths: 1, amount: 500000, dueDate: '2026-10-31T16:59:59Z', status: 'Unpaid', isOverdue: false, feeType: 'Monthly', unitAmount: 500000, units: 1, payments: [] }
let invoice: TuitionInvoice
function mount(component: React.ReactNode) {
  const cache = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  const view = render(<QueryClientProvider client={cache}>{component}</QueryClientProvider>)
  return { ...view, cache }
}
beforeEach(() => {
  invoice = { ...base, payments: [] }
  vi.mocked(tuitionApi.list).mockImplementation(async () => [{ ...invoice }])
  vi.mocked(tuitionApi.checkout).mockResolvedValue({ invoiceId: 'invoice-1', bankBin: '970436', bankName: 'Vietcombank', accountNumber: '0012345678', accountHolder: 'NGUYEN VAN A', amount: 500000, transferContent: 'Toan9A-T10/2026-MinhAnh', qrTransferContent: 'Toan9A-T10/2026-MinhAnh', qrUrl: 'https://img.vietqr.io/image/970436-0012345678-compact2.png' })
  vi.mocked(tuitionApi.action).mockImplementation(async (_, action) => { invoice = { ...invoice, status: action === 'report-transfer' ? 'Pending' : action === 'not-received' ? 'Unpaid' : 'Paid' } })
})

describe('student tuition payment states', () => {
  it('shows an estimate without checkout or reporting', async () => {
    invoice.status = 'Review'; invoice.reviewDeadline = '2026-11-02T00:00:00Z'
    mount(<StudentTuitionCard classId="class-1" />)
    await screen.findByText('Hạn sửa')
    fireEvent.click(screen.getByRole('button', { name: 'Xem học phí' }))
    await screen.findByText('Học phí tạm tính — chưa yêu cầu thanh toán')
    expect(screen.queryByText('Mở VietQR')).toBeNull()
    expect(screen.queryByText('Tôi đã chuyển khoản')).toBeNull()
    expect(tuitionApi.checkout).not.toHaveBeenCalled()
  })

  it('prioritizes issued debt and shows the estimate only inside details', async () => {
    vi.mocked(tuitionApi.list).mockResolvedValue([{ ...invoice, invoiceId: 'estimate', status: 'Draft', amount: 300000 }, invoice])
    mount(<StudentTuitionCard classId="class-1" />)
    await screen.findByText('500.000đ')
    expect(screen.queryByText('300.000đ')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Xem học phí' }))
    await screen.findByText('300.000đ')
    expect(screen.getAllByText('Mở VietQR')).toHaveLength(1)
  })

  it('switches to the next estimate after issued tuition is paid', async () => {
    vi.mocked(tuitionApi.list).mockResolvedValue([{ ...invoice, status: 'Paid' }, { ...invoice, invoiceId: 'estimate', status: 'Draft', amount: 300000 }])
    mount(<StudentTuitionCard classId="class-1" />)
    await screen.findByText('300.000đ')
    expect(screen.queryByText('500.000đ')).toBeNull()
  })
  it('shows pending without an open-QR button or another report action', async () => {
    invoice.status = 'Pending'
    mount(<StudentTuitionCard classId="class-1" />)
    await screen.findByText('Chờ xác nhận')
    fireEvent.click(screen.getByRole('button', { name: 'Xem học phí' }))
    await screen.findByRole('dialog')
    expect(screen.queryByText('Mở VietQR')).toBeNull()
    expect(screen.queryByText('Tôi đã chuyển khoản')).toBeNull()
    expect(tuitionApi.checkout).not.toHaveBeenCalled()
  })

  it('reports a transfer then closes QR and locks further payment', async () => {
    mount(<StudentTuitionCard classId="class-1" />)
    await screen.findByText('Chưa nộp')
    fireEvent.click(screen.getByRole('button', { name: 'Xem học phí' }))
    fireEvent.click(await screen.findByText('Mở VietQR'))
    await screen.findByAltText('Mã VietQR chuyển khoản học phí')
    expect(screen.getByText('Toan9A-T10/2026-MinhAnh')).toBeInTheDocument()
    expect(screen.queryByText(/Nội dung trong QR:/)).toBeNull()
    fireEvent.click(screen.getByText('Tôi đã chuyển khoản'))
    fireEvent.click(await screen.findByText('Tôi đã chuyển'))
    await waitFor(() => expect(tuitionApi.action).toHaveBeenCalledWith('invoice-1', 'report-transfer', expect.objectContaining({ accountNumber: '0012345678' })))
    await waitFor(() => expect(screen.queryByAltText('Mã VietQR chuyển khoản học phí')).toBeNull())
    expect(screen.queryByText('Mở VietQR')).toBeNull()
    expect(screen.getAllByText('Chờ giáo viên xác nhận').length).toBeGreaterThan(0)
  })

  it('unlocks QR after rejection and shows paid after teacher confirmation', async () => {
    invoice.status = 'Pending'
    const { cache } = mount(<StudentTuitionCard classId="class-1" />)
    await screen.findByText('Chờ xác nhận')
    fireEvent.click(screen.getByRole('button', { name: 'Xem học phí' }))
    invoice = { ...invoice, status: 'Unpaid' }
    await cache.invalidateQueries({ queryKey: ['tuition'] })
    await screen.findByText('Mở VietQR')
    invoice = { ...invoice, status: 'Paid' }
    await cache.invalidateQueries({ queryKey: ['tuition'] })
    await waitFor(() => expect(screen.queryByText('Mở VietQR')).toBeNull())
    expect(screen.getAllByText('Đã nộp').length).toBeGreaterThan(0)
  })

  it('never exposes cash submission to a student', async () => {
    mount(<StudentTuitionCard classId="class-1" />)
    await screen.findByText('Chưa nộp')
    fireEvent.click(screen.getByRole('button', { name: 'Xem học phí' }))
    await screen.findByText('Mở VietQR')
    expect(screen.queryByText('Thu tiền mặt')).toBeNull()
    expect(screen.queryByText('Tôi đã nộp tiền mặt')).toBeNull()
  })
})

describe('teacher tuition actions', () => {
  it('shows cash collection directly for an unpaid invoice', async () => {
    mount(<TeacherTuitionPanel classId="class-1" />)
    const row = (await screen.findAllByText('Nguyễn Minh Anh'))[0].closest('tr')!
    expect(within(row).getByText('Thu tiền mặt')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Chốt học phí' })).toBeNull()
    expect(within(row).queryByText('Đã nhận')).toBeNull()
    fireEvent.click(within(row).getByText('Thu tiền mặt'))
    fireEvent.click(await screen.findByText('Đã thu', { selector: 'button span' }))
    await waitFor(() => expect(tuitionApi.action).toHaveBeenCalledWith('invoice-1', 'cash', undefined))
  })

  it('shows received/not-received buttons for pending transfers and hides cash', async () => {
    invoice.status = 'Pending'
    mount(<TeacherTuitionPanel classId="class-1" />)
    const row = (await screen.findAllByText('Nguyễn Minh Anh'))[0].closest('tr')!
    expect(within(row).getByText('Đã nhận')).toBeTruthy()
    expect(within(row).getByText('Chưa nhận')).toBeTruthy()
    expect(within(row).queryByText('Thu tiền mặt')).toBeNull()
  })
})
