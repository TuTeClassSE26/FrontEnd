import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'
import { parseDashboardFilter, serializeDashboardFilter } from '@/features/classes/utils/dashboardFilter'
import {
  buildDashboardTasks,
  buildWeekStrip,
  classSessionList,
  splitAttendance,
  compactMoney,
  issuesByClass,
  nextSessionByClass,
  overdueSummary,
  previousRange,
  relativeSessionLabel,
  sortClassRows,
  emptyIssues,
  tuitionMonthlySeries,
  tuitionPeriodSummary,
  type DashboardInvoice,
  type DashboardSession,
} from '@/features/classes/utils/teacherDashboard.utils'

const now = dayjs('2026-12-06T14:51:00')
const december = { start: dayjs('2026-12-01').toISOString(), end: dayjs('2027-01-01').toISOString() }
const november = previousRange(december, 'month')

let seq = 0
function invoice(overrides: Partial<DashboardInvoice>): DashboardInvoice {
  seq += 1
  return {
    invoiceId: `i-${seq}`,
    classId: 'c-1',
    className: 'Toán 9B',
    amount: 1_000_000,
    status: 'Unpaid',
    isOverdue: false,
    dueDate: '2026-12-20T00:00:00Z',
    month: 12,
    year: 2026,
    periodMonths: 1,
    payments: [],
    ...overrides,
  }
}

const confirmed = (reviewedAt: string) => [{ status: 'Confirmed', reviewedAt }]

function session(id: string, start: string, end: string, overrides: Partial<DashboardSession> = {}): DashboardSession {
  return {
    sessionId: id,
    classId: 'c-1',
    className: 'Toán 9B',
    startDateTime: dayjs(start).toISOString(),
    endDateTime: dayjs(end).toISOString(),
    isOnline: false,
    status: 'Scheduled',
    ...overrides,
  }
}

describe('compactMoney', () => {
  it('rút gọn theo triệu, tỷ và nghìn với dấu phẩy thập phân', () => {
    expect(compactMoney(38_500_000)).toBe('38,5 tr')
    expect(compactMoney(62_000_000)).toBe('62 tr')
    expect(compactMoney(1_250_000_000)).toBe('1,3 tỷ')
    expect(compactMoney(850_000)).toBe('850k')
    expect(compactMoney(0)).toBe('0đ')
  })
})

describe('previousRange', () => {
  it('lùi một tháng, một năm, hoặc đúng độ dài của tuần / khoảng tùy chọn', () => {
    expect(dayjs(november.start).format('YYYY-MM-DD')).toBe('2026-11-01')
    expect(dayjs(november.end).format('YYYY-MM-DD')).toBe('2026-12-01')
    const week = { start: dayjs('2026-11-30').toISOString(), end: dayjs('2026-12-07').toISOString() }
    const before = previousRange(week, 'week')
    expect(dayjs(before.start).format('YYYY-MM-DD')).toBe('2026-11-23')
    expect(dayjs(before.end).format('YYYY-MM-DD')).toBe('2026-11-30')
    const custom = { start: dayjs('2026-12-05').toISOString(), end: dayjs('2026-12-08').toISOString() }
    expect(dayjs(previousRange(custom, 'custom').start).format('YYYY-MM-DD')).toBe('2026-12-02')
  })
})

describe('tuitionPeriodSummary', () => {
  it('chỉ tính hóa đơn đã phát hành vào dự kiến, và tách phần đã thu / chờ xác nhận', () => {
    const invoices = [
      invoice({ status: 'Paid', amount: 3_000_000, payments: confirmed('2026-12-03T02:00:00Z') }),
      invoice({ status: 'Pending', amount: 2_000_000 }),
      invoice({ status: 'Unpaid', amount: 1_000_000 }),
      invoice({ status: 'Draft', amount: 9_000_000 }),
      invoice({ status: 'Review', amount: 9_000_000 }),
      invoice({ status: 'Paid', amount: 5_000_000, month: 10, payments: confirmed('2026-10-05T02:00:00Z') }),
    ]
    const summary = tuitionPeriodSummary(invoices, december, november, now)
    expect(summary.expected).toBe(6_000_000)
    expect(summary.collected).toBe(3_000_000)
    expect(summary.pending).toBe(2_000_000)
    expect(summary.invoiceCount).toBe(3)
    expect(summary.percent).toBe(50)
    expect(summary.changePercent).toBeNull()
  })

  it('so với cùng thời điểm của kỳ trước, không tính khoản kỳ trước thu sau mốc đó', () => {
    const invoices = [
      invoice({ status: 'Paid', amount: 3_000_000, payments: confirmed('2026-12-03T02:00:00Z') }),
      // Tháng 11: 2 triệu thu trước ngày 06/11, 4 triệu thu sau đó.
      invoice({ status: 'Paid', amount: 2_000_000, month: 11, payments: confirmed('2026-11-04T02:00:00Z') }),
      invoice({ status: 'Paid', amount: 4_000_000, month: 11, payments: confirmed('2026-11-20T02:00:00Z') }),
    ]
    const summary = tuitionPeriodSummary(invoices, december, november, now)
    expect(summary.changePercent).toBe(50)
  })

  it('lọc theo lớp khi đang chọn một lớp', () => {
    const invoices = [invoice({ amount: 1_000_000 }), invoice({ classId: 'c-2', amount: 7_000_000 })]
    expect(tuitionPeriodSummary(invoices, december, november, now, 'c-2').expected).toBe(7_000_000)
  })

  it('hóa đơn nhiều tháng được tính vào mọi tháng mà kỳ của nó phủ', () => {
    const quarterly = invoice({ month: 11, periodMonths: 3, amount: 6_000_000 })
    expect(tuitionPeriodSummary([quarterly], december, november, now).expected).toBe(6_000_000)
  })
})

describe('overdueSummary', () => {
  it('cộng hóa đơn quá hạn chưa báo chuyển, đếm lớp và ngày quá hạn lâu nhất', () => {
    const invoices = [
      invoice({ isOverdue: true, amount: 1_600_000, dueDate: dayjs('2026-10-26T14:51:00').toISOString() }),
      invoice({ isOverdue: true, amount: 1_000_000, dueDate: dayjs('2026-11-30T14:51:00').toISOString() }),
      invoice({ isOverdue: true, classId: 'c-2', className: 'Vật lý 10A1', amount: 800_000, dueDate: '2026-11-20T00:00:00Z' }),
      // Đã báo chuyển: nằm ở mục "chờ xác nhận", không tính quá hạn.
      invoice({ isOverdue: true, status: 'Pending', amount: 5_000_000, dueDate: '2026-09-01T00:00:00Z' }),
    ]
    const summary = overdueSummary(invoices, now)
    expect(summary.amount).toBe(3_400_000)
    expect(summary.invoiceCount).toBe(3)
    expect(summary.classCount).toBe(2)
    expect(summary.oldestDays).toBe(41)
    expect(summary.byClass.get('c-1')).toEqual({ className: 'Toán 9B', count: 2, amount: 2_600_000 })
  })
})

describe('tuitionMonthlySeries', () => {
  it('tạo 6 tháng liên tiếp và chia đã thu / chờ xác nhận / chưa đến hạn, bỏ khoản quá hạn', () => {
    const invoices = [
      invoice({ status: 'Paid', amount: 3_000_000, payments: confirmed('2026-12-03T02:00:00Z') }),
      invoice({ status: 'Pending', amount: 2_000_000 }),
      invoice({ status: 'Unpaid', amount: 1_000_000 }),
      invoice({ status: 'Unpaid', isOverdue: true, amount: 4_000_000 }),
      invoice({ status: 'Paid', amount: 5_000_000, month: 7, payments: confirmed('2026-07-05T02:00:00Z') }),
      invoice({ status: 'Paid', amount: 5_000_000, month: 6 }),
    ]
    const series = tuitionMonthlySeries(invoices, now, now)
    expect(series.map(point => point.label)).toEqual(['T7', 'T8', 'T9', 'T10', 'T11', 'T12'])
    expect(series[0]).toMatchObject({ paid: 5_000_000, total: 5_000_000, isCurrent: false })
    expect(series[5]).toMatchObject({ paid: 3_000_000, pending: 2_000_000, notDue: 1_000_000, total: 6_000_000, isCurrent: true })
  })

  it('ghi năm cho tháng khác năm hiện tại', () => {
    const series = tuitionMonthlySeries([], dayjs('2026-02-10'), now)
    expect(series[0].label).toBe('T9/25')
  })
})

describe('buildDashboardTasks', () => {
  const approvals = [
    { classId: 'c-1', className: 'Toán 9B', count: 0 },
    { classId: 'c-2', className: 'Toán 8A', count: 3 },
  ]

  it('sắp theo mức khẩn cấp và gom theo lớp', () => {
    const invoices = [
      invoice({ isOverdue: true, amount: 1_000_000 }),
      invoice({ isOverdue: true, amount: 2_000_000, classId: 'c-2', className: 'Toán 8A' }),
      invoice({ isOverdue: true, amount: 2_000_000, classId: 'c-2', className: 'Toán 8A' }),
      invoice({ status: 'Pending' }),
      invoice({ status: 'Review' }),
    ]
    const grading = [
      { classId: 'c-1', className: 'Toán 9B', count: 8 },
      { classId: 'c-2', className: 'Toán 8A', count: 0 },
    ]
    const tasks = buildDashboardTasks({ invoices, grading, approvals })
    expect(tasks.map(task => task.kind)).toEqual(['overdue', 'payment', 'review', 'grading', 'approval'])
    expect(tasks[0]).toMatchObject({ severity: 'critical', count: 3, amount: 5_000_000 })
    expect(tasks[0].classes.map(item => `${item.className}:${item.count}`)).toEqual(['Toán 8A:2', 'Toán 9B:1'])
    expect(tasks[0].classes.map(item => item.amount)).toEqual([4_000_000, 1_000_000])
    expect(tasks[3]).toMatchObject({ count: 8, amount: null })
    expect(tasks[4].classes).toEqual([{ classId: 'c-2', className: 'Toán 8A', count: 3 }])

    const issues = issuesByClass(tasks)
    expect(issues.get('c-1')).toEqual({ overdue: 1, payment: 1, review: 1, grading: 8, approval: 0 })
    expect(issues.get('c-2')).toEqual({ overdue: 2, payment: 0, review: 0, grading: 0, approval: 3 })
  })

  it('bỏ mục chưa tải được thay vì hiện số sai, và lọc theo lớp', () => {
    const tasks = buildDashboardTasks({ invoices: null, grading: null, approvals })
    expect(tasks.map(task => task.kind)).toEqual(['approval'])
    expect(buildDashboardTasks({ invoices: null, grading: null, approvals, classId: 'c-1' })).toEqual([])
  })
})

describe('buildWeekStrip', () => {
  it('tạo 7 cột từ hôm nay và gán trạng thái đã dạy / buổi kế tiếp / sắp tới / đã hủy', () => {
    const sessions = [
      session('a', '2026-12-06T08:00:00', '2026-12-06T09:30:00'),
      session('c', '2026-12-06T19:00:00', '2026-12-06T20:30:00'),
      session('b', '2026-12-06T15:30:00', '2026-12-06T17:00:00', { classId: 'c-2', className: 'Vật lý 10A1' }),
      session('d', '2026-12-10T19:30:00', '2026-12-10T21:00:00', { status: 'Cancelled' }),
      session('e', '2026-12-13T08:00:00', '2026-12-13T09:30:00'),
    ]
    const week = buildWeekStrip(sessions, now)
    expect(week).toHaveLength(7)
    expect(week[0]).toMatchObject({ key: '2026-12-06', isToday: true })
    expect(week[6].key).toBe('2026-12-12')
    expect(week[0].sessions.map(item => `${item.session.sessionId}:${item.state}`)).toEqual(['a:done', 'b:next', 'c:upcoming'])
    expect(week[4].sessions.map(item => item.state)).toEqual(['cancelled'])
    expect(week.flatMap(day => day.sessions).some(item => item.session.sessionId === 'e')).toBe(false)
  })

  it('coi buổi đang diễn ra là buổi kế tiếp', () => {
    const week = buildWeekStrip([session('a', '2026-12-06T14:00:00', '2026-12-06T15:30:00')], now)
    expect(week[0].sessions[0].state).toBe('next')
  })
})

describe('nextSessionByClass + relativeSessionLabel', () => {
  it('lấy buổi chưa hủy sớm nhất của từng lớp', () => {
    const sessions = [
      session('a', '2026-12-08T18:00:00', '2026-12-08T19:30:00'),
      session('b', '2026-12-07T18:00:00', '2026-12-07T19:30:00', { status: 'Cancelled' }),
      session('c', '2026-12-09T18:00:00', '2026-12-09T19:30:00'),
      session('d', '2026-12-06T19:00:00', '2026-12-06T20:30:00', { classId: 'c-2' }),
    ]
    const next = nextSessionByClass(sessions, now)
    expect(next.get('c-1')?.sessionId).toBe('a')
    expect(relativeSessionLabel(next.get('c-1')!.startDateTime, now)).toBe('T3 08/12 · 18:00')
    expect(relativeSessionLabel(next.get('c-2')!.startDateTime, now)).toBe('Hôm nay · 19:00')
    expect(relativeSessionLabel(dayjs('2026-12-07T08:00:00').toISOString(), now)).toBe('Mai · 08:00')
  })
})

describe('sortClassRows', () => {
  it('đưa lớp có vấn đề lên đầu (quá hạn trước), lớp đã kết thúc / nháp xuống cuối', () => {
    const row = (className: string, status: string, issues: Partial<ReturnType<typeof emptyIssues>> = {}) => ({
      className,
      status,
      issues: { ...emptyIssues(), ...issues },
    })
    const sorted = sortClassRows([
      row('Toán 7 (mới)', 'Draft'),
      row('Hóa 11', 'Active'),
      row('Toán 9A', 'Active', { grading: 4, payment: 2 }),
      row('Toán 9 – Ôn hè', 'Completed'),
      row('Toán 9B', 'Active', { overdue: 4 }),
    ])
    expect(sorted.map(item => item.className)).toEqual(['Toán 9B', 'Toán 9A', 'Hóa 11', 'Toán 7 (mới)', 'Toán 9 – Ôn hè'])
  })
})

describe('classSessionList + splitAttendance', () => {
  it('lấy buổi của lớp trong kỳ, mới nhất trước, đếm theo trạng thái', () => {
    const sessions = [
      session('a', '2026-12-01T08:00:00', '2026-12-01T09:30:00'),
      session('b', '2026-12-03T08:00:00', '2026-12-03T09:30:00', { status: 'Cancelled' }),
      session('c', '2026-12-10T08:00:00', '2026-12-10T09:30:00'),
      session('d', '2026-11-28T08:00:00', '2026-11-28T09:30:00'),
      session('e', '2026-12-02T08:00:00', '2026-12-02T09:30:00', { classId: 'c-2' }),
    ]
    const list = classSessionList(sessions, 'c-1', december, now)
    expect(list.items.map(item => `${item.session.sessionId}:${item.state}`)).toEqual(['c:upcoming', 'b:cancelled', 'a:done'])
    expect(list.counts).toEqual({ done: 1, upcoming: 1, cancelled: 1 })
  })

  it('chia có mặt / vắng / chưa điểm danh, nhận biết buổi chưa điểm danh', () => {
    const students = [
      { fullName: 'An', status: 'Present' },
      { fullName: 'Bình', status: 'Absent' },
      { fullName: 'Chi', status: null },
    ]
    expect(splitAttendance({ hasOpened: true, students })).toEqual({ present: ['An'], absent: ['Bình'], unmarked: ['Chi'], notTaken: false })
    expect(splitAttendance({ hasOpened: false, students: [] }).notTaken).toBe(true)
    expect(splitAttendance({ hasOpened: true, students: [{ fullName: 'An', status: null }] }).notTaken).toBe(true)
  })
})

describe('dashboard filter URL', () => {
  const read = (query: string) => parseDashboardFilter(new URLSearchParams(query), now)

  it('đọc kỳ, ngày, khoảng tùy chọn và lớp; bỏ qua giá trị sai', () => {
    const year = read('mode=year&at=2025-03-10&classId=55555555-5555-5555-5555-555555555503')
    expect(year.mode).toBe('year')
    expect(year.anchor.format('YYYY-MM-DD')).toBe('2025-03-10')
    expect(year.classId).toBe('55555555-5555-5555-5555-555555555503')

    const custom = read('mode=custom&from=2026-12-10&to=2026-12-01')
    expect(custom.mode).toBe('custom')
    expect(custom.custom.map(day => day.format('YYYY-MM-DD'))).toEqual(['2026-12-01', '2026-12-10'])

    const bad = read('mode=decade&at=2026-13-45&classId=<script>')
    expect(bad.mode).toBe('month')
    expect(bad.anchor.isSame(now, 'day')).toBe(true)
    expect(bad.classId).toBeNull()
    expect(read('mode=custom').mode).toBe('month')
  })

  it('ghi gọn: bộ lọc mặc định cho query rỗng, và đọc lại ra đúng bộ lọc', () => {
    expect(serializeDashboardFilter(read(''), now).toString()).toBe('')
    for (const query of ['mode=week&at=2026-12-02', 'mode=custom&from=2026-11-01&to=2026-11-15&classId=c-1', 'mode=month&at=2026-10-01']) {
      expect(serializeDashboardFilter(read(query), now).toString()).toBe(query)
    }
  })
})
