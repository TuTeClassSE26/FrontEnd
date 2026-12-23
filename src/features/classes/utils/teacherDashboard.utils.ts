import dayjs, { type Dayjs } from 'dayjs'
import { collectedTuitionPoint } from '@/features/tuition'
import type { SessionStatsMode } from './sessionStatsRange'

/* ------------------------------------------------------------------ */
/* Kiểu dữ liệu tối thiểu mà các hàm cần (khớp với DTO của Backend)    */
/* ------------------------------------------------------------------ */

export interface DashboardInvoice {
  invoiceId: string
  classId: string
  className: string
  amount: number
  status: string
  isOverdue: boolean
  dueDate: string
  month: number
  year: number
  periodMonths?: number
  payments?: readonly { status: string; reviewedAt: string | null }[] | null
}

export interface DashboardSession {
  sessionId: string
  classId: string
  className: string
  startDateTime: string
  endDateTime: string
  isOnline: boolean
  locationDisplay?: string | null
  location?: string | null
  status?: string | null
}

export interface DashboardRange {
  /** Inclusive start, ISO string. */
  start: string
  /** Exclusive end, ISO string. */
  end: string
}

/** Hóa đơn đã phát hành: đã có số tiền cuối, được tính vào "dự kiến". */
const PUBLISHED = new Set(['Unpaid', 'Pending', 'Paid'])

export function isPublishedInvoice(invoice: Pick<DashboardInvoice, 'status'>) {
  return PUBLISHED.has(invoice.status)
}

/** Quá hạn và học sinh chưa báo chuyển (hóa đơn Pending đã nằm ở mục "chờ xác nhận"). */
export function isOverdueInvoice(invoice: Pick<DashboardInvoice, 'status' | 'isOverdue'>) {
  return invoice.isOverdue && invoice.status === 'Unpaid'
}

/* ------------------------------------------------------------------ */
/* Định dạng                                                            */
/* ------------------------------------------------------------------ */

const decimal = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })

/** 38500000 → "38,5 tr"; 1250000000 → "1,3 tỷ"; 850000 → "850k". */
export function compactMoney(value: number) {
  const abs = Math.abs(value)
  if (abs >= 1e9) return `${decimal.format(value / 1e9)} tỷ`
  if (abs >= 1e6) return `${decimal.format(value / 1e6)} tr`
  if (abs >= 1e3) return `${decimal.format(value / 1e3)}k`
  return `${decimal.format(value)}đ`
}

export function percentOf(part: number, total: number) {
  return total > 0 ? Math.round(part / total * 100) : 0
}

const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const WEEKDAY_LONG = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']

export function weekdayShort(value: Dayjs) {
  return WEEKDAY_SHORT[value.day()]
}

export function longDateLabel(value: Dayjs) {
  return `${WEEKDAY_LONG[value.day()]}, ${value.format('DD/MM/YYYY')}`
}

/* ------------------------------------------------------------------ */
/* Khoảng thời gian                                                     */
/* ------------------------------------------------------------------ */

/** Khoảng liền trước có cùng độ dài: tuần trước, tháng trước, năm trước, hoặc lùi đúng số ngày của khoảng tùy chọn. */
export function previousRange(range: DashboardRange, mode: SessionStatsMode): DashboardRange {
  const start = dayjs(range.start)
  const end = dayjs(range.end)
  if (mode === 'month' || mode === 'year') {
    return { start: start.subtract(1, mode).toISOString(), end: end.subtract(1, mode).toISOString() }
  }
  const days = Math.max(1, Math.round(end.diff(start, 'day', true)))
  return { start: start.subtract(days, 'day').toISOString(), end: start.toISOString() }
}

export function previousPeriodLabel(range: DashboardRange, mode: SessionStatsMode) {
  const start = dayjs(range.start)
  if (mode === 'month') return `tháng ${start.format('M')}`
  if (mode === 'year') return `năm ${start.format('YYYY')}`
  if (mode === 'week') return 'tuần trước'
  return 'kỳ trước'
}

/** Tháng tính phí của hóa đơn [đầu tháng, đầu tháng + số tháng của kỳ), theo giờ địa phương. */
function billingWindow(invoice: Pick<DashboardInvoice, 'month' | 'year' | 'periodMonths'>) {
  const start = dayjs(new Date(invoice.year, invoice.month - 1, 1))
  return { start, end: start.add(Math.max(1, invoice.periodMonths ?? 1), 'month') }
}

function overlaps(invoice: DashboardInvoice, range: DashboardRange) {
  const { start, end } = billingWindow(invoice)
  return start.isBefore(dayjs(range.end)) && end.isAfter(dayjs(range.start))
}

function inClass(classId: string | null | undefined) {
  return (invoice: { classId: string }) => !classId || invoice.classId === classId
}

/* ------------------------------------------------------------------ */
/* Học phí trong kỳ                                                     */
/* ------------------------------------------------------------------ */

export interface TuitionPeriodFigures {
  /** Tổng hóa đơn đã phát hành có kỳ tính phí nằm trong khoảng. */
  expected: number
  /** Phần đã thu của các hóa đơn đó (thanh toán đã xác nhận đến mốc `cutoff`). */
  collected: number
  /** Học sinh đã báo chuyển, giáo viên chưa xác nhận. */
  pending: number
  invoiceCount: number
}

function periodFigures(invoices: readonly DashboardInvoice[], range: DashboardRange, cutoff: Dayjs): TuitionPeriodFigures {
  let expected = 0
  let collected = 0
  let pending = 0
  let invoiceCount = 0
  for (const invoice of invoices) {
    if (!isPublishedInvoice(invoice) || !overlaps(invoice, range)) continue
    invoiceCount += 1
    expected += invoice.amount
    const point = collectedTuitionPoint(invoice)
    if (point && !point.date.isAfter(cutoff)) collected += invoice.amount
    else if (invoice.status === 'Pending') pending += invoice.amount
  }
  return { expected, collected, pending, invoiceCount }
}

export interface TuitionPeriodSummary extends TuitionPeriodFigures {
  percent: number
  /** % thay đổi số đã thu so với cùng thời điểm của kỳ trước; null khi kỳ trước chưa thu gì. */
  changePercent: number | null
}

/**
 * Học phí đã thu so với dự kiến của khoảng đang xem, và mức thay đổi so với cùng kỳ trước
 * (kỳ trước chỉ tính các khoản đã thu trước mốc tương ứng với "bây giờ", để so sánh công bằng).
 */
export function tuitionPeriodSummary(
  invoices: readonly DashboardInvoice[],
  range: DashboardRange,
  previous: DashboardRange,
  now: Dayjs,
  classId?: string | null,
): TuitionPeriodSummary {
  const scoped = invoices.filter(inClass(classId))
  const current = periodFigures(scoped, range, now)
  const shift = dayjs(range.start).diff(dayjs(previous.start))
  const before = periodFigures(scoped, previous, now.subtract(shift, 'millisecond'))
  return {
    ...current,
    percent: percentOf(current.collected, current.expected),
    changePercent: before.collected > 0
      ? Math.round((current.collected - before.collected) / before.collected * 100)
      : null,
  }
}

/** Đã thu / dự kiến của từng lớp trong khoảng đang xem. */
export function tuitionByClass(invoices: readonly DashboardInvoice[], range: DashboardRange, now: Dayjs) {
  const groups = new Map<string, DashboardInvoice[]>()
  for (const invoice of invoices) {
    const list = groups.get(invoice.classId) ?? []
    list.push(invoice)
    groups.set(invoice.classId, list)
  }
  const result = new Map<string, TuitionPeriodFigures>()
  for (const [classId, list] of groups) result.set(classId, periodFigures(list, range, now))
  return result
}

/* ------------------------------------------------------------------ */
/* Học phí quá hạn                                                      */
/* ------------------------------------------------------------------ */

export interface OverdueSummary {
  amount: number
  invoiceCount: number
  classCount: number
  /** Số ngày quá hạn của hóa đơn lâu nhất. */
  oldestDays: number
  byClass: Map<string, { className: string; count: number; amount: number }>
}

export function overdueSummary(invoices: readonly DashboardInvoice[], now: Dayjs, classId?: string | null): OverdueSummary {
  const byClass = new Map<string, { className: string; count: number; amount: number }>()
  let amount = 0
  let invoiceCount = 0
  let oldestDays = 0
  for (const invoice of invoices.filter(inClass(classId))) {
    if (!isOverdueInvoice(invoice)) continue
    amount += invoice.amount
    invoiceCount += 1
    oldestDays = Math.max(oldestDays, Math.max(0, Math.floor(now.diff(dayjs(invoice.dueDate), 'day', true))))
    const entry = byClass.get(invoice.classId) ?? { className: invoice.className, count: 0, amount: 0 }
    entry.count += 1
    entry.amount += invoice.amount
    byClass.set(invoice.classId, entry)
  }
  return { amount, invoiceCount, classCount: byClass.size, oldestDays, byClass }
}

/* ------------------------------------------------------------------ */
/* Học phí 6 tháng                                                      */
/* ------------------------------------------------------------------ */

export interface TuitionMonthPoint {
  key: string
  label: string
  isCurrent: boolean
  paid: number
  pending: number
  notDue: number
  total: number
}

/**
 * Học phí theo tháng tính phí của hóa đơn, `months` tháng kết thúc ở tháng `endMonth`.
 * Chỉ gồm đã thu, chờ xác nhận và chưa đến hạn; khoản quá hạn có KPI riêng nên không vẽ ở đây.
 */
export function tuitionMonthlySeries(
  invoices: readonly DashboardInvoice[],
  endMonth: Dayjs,
  now: Dayjs,
  classId?: string | null,
  months = 6,
): TuitionMonthPoint[] {
  const last = endMonth.startOf('month')
  const points = Array.from({ length: months }, (_, index) => {
    const month = last.subtract(months - 1 - index, 'month')
    return {
      key: month.format('YYYY-MM'),
      label: `T${month.format('M')}${month.year() !== now.year() ? `/${month.format('YY')}` : ''}`,
      isCurrent: month.isSame(now, 'month'),
      paid: 0,
      pending: 0,
      notDue: 0,
      total: 0,
    }
  })
  const byKey = new Map(points.map(point => [point.key, point]))
  for (const invoice of invoices.filter(inClass(classId))) {
    if (!isPublishedInvoice(invoice)) continue
    const point = byKey.get(`${invoice.year}-${String(invoice.month).padStart(2, '0')}`)
    if (!point) continue
    if (collectedTuitionPoint(invoice)) point.paid += invoice.amount
    else if (invoice.status === 'Pending') point.pending += invoice.amount
    else if (!invoice.isOverdue) point.notDue += invoice.amount
  }
  for (const point of points) point.total = point.paid + point.pending + point.notDue
  return points
}

/* ------------------------------------------------------------------ */
/* Việc cần xử lý                                                       */
/* ------------------------------------------------------------------ */

export type DashboardTaskKind = 'overdue' | 'payment' | 'review' | 'grading' | 'approval'

export interface DashboardTaskClass {
  classId: string
  className: string
  count: number
  /** Tổng tiền của lớp này; chỉ có ở các việc về hóa đơn. */
  amount?: number
}

export interface DashboardTask {
  kind: DashboardTaskKind
  severity: 'critical' | 'warning' | 'normal'
  count: number
  amount: number | null
  classes: DashboardTaskClass[]
}

const TASK_ORDER: DashboardTaskKind[] = ['overdue', 'payment', 'review', 'grading', 'approval']
const TASK_SEVERITY: Record<DashboardTaskKind, DashboardTask['severity']> = {
  overdue: 'critical',
  payment: 'warning',
  review: 'warning',
  grading: 'normal',
  approval: 'normal',
}

export interface DashboardClassCount {
  classId: string
  className: string
  count: number
}

function invoiceTask(kind: DashboardTaskKind, invoices: readonly DashboardInvoice[], match: (invoice: DashboardInvoice) => boolean): DashboardTask {
  const byClass = new Map<string, DashboardTaskClass>()
  let amount = 0
  let count = 0
  for (const invoice of invoices) {
    if (!match(invoice)) continue
    count += 1
    amount += invoice.amount
    const entry = byClass.get(invoice.classId) ?? { classId: invoice.classId, className: invoice.className, count: 0, amount: 0 }
    entry.count += 1
    entry.amount = (entry.amount ?? 0) + invoice.amount
    byClass.set(invoice.classId, entry)
  }
  return { kind, severity: TASK_SEVERITY[kind], count, amount, classes: sortClasses([...byClass.values()]) }
}

function countTask(kind: DashboardTaskKind, counts: readonly DashboardClassCount[]): DashboardTask {
  const classes = sortClasses(counts.filter(item => item.count > 0).map(item => ({ ...item })))
  return { kind, severity: TASK_SEVERITY[kind], count: classes.reduce((sum, item) => sum + item.count, 0), amount: null, classes }
}

function sortClasses(classes: DashboardTaskClass[]) {
  return classes.sort((left, right) => right.count - left.count || left.className.localeCompare(right.className, 'vi'))
}

/**
 * Danh sách việc cần xử lý, sắp theo mức khẩn cấp (quá hạn → chờ xác nhận → chờ duyệt phát hành → chờ chấm → vào lớp).
 * `grading` là null khi chưa tải xong bài tập: mục đó bị bỏ qua thay vì hiện số sai.
 */
export function buildDashboardTasks(input: {
  invoices: readonly DashboardInvoice[] | null
  grading: readonly DashboardClassCount[] | null
  approvals: readonly DashboardClassCount[]
  classId?: string | null
}): DashboardTask[] {
  const invoices = (input.invoices ?? []).filter(inClass(input.classId))
  const scope = <T extends { classId: string }>(list: readonly T[]) => list.filter(inClass(input.classId))
  const tasks: DashboardTask[] = []
  if (input.invoices) {
    tasks.push(invoiceTask('overdue', invoices, isOverdueInvoice))
    tasks.push(invoiceTask('payment', invoices, invoice => invoice.status === 'Pending'))
    tasks.push(invoiceTask('review', invoices, invoice => invoice.status === 'Review'))
  }
  if (input.grading) tasks.push(countTask('grading', scope(input.grading)))
  tasks.push(countTask('approval', scope(input.approvals)))
  return tasks
    .filter(task => task.count > 0)
    .sort((left, right) => TASK_ORDER.indexOf(left.kind) - TASK_ORDER.indexOf(right.kind))
}

/* ------------------------------------------------------------------ */
/* Lịch 7 ngày                                                          */
/* ------------------------------------------------------------------ */

export type WeekSessionState = 'done' | 'next' | 'upcoming' | 'cancelled'

export interface WeekSession<T extends DashboardSession = DashboardSession> {
  session: T
  state: WeekSessionState
  start: Dayjs
  end: Dayjs
}

export interface WeekDay<T extends DashboardSession = DashboardSession> {
  key: string
  date: Dayjs
  isToday: boolean
  sessions: WeekSession<T>[]
}

/** Trạng thái một buổi tại thời điểm `now`: đã hủy, đã dạy (đã kết thúc hoặc đánh dấu hoàn thành) hay sắp tới. */
export function sessionState(session: DashboardSession, end: Dayjs, now: Dayjs): Exclude<WeekSessionState, 'next'> {
  if (session.status === 'Cancelled') return 'cancelled'
  if (session.status === 'Completed' || !end.isAfter(now)) return 'done'
  return 'upcoming'
}

/** Buổi kế tiếp: buổi chưa hủy sớm nhất chưa kết thúc (kể cả buổi đang diễn ra). */
export function nextSession<T extends DashboardSession>(sessions: readonly T[], now: Dayjs): T | null {
  let best: T | null = null
  for (const session of sessions) {
    if (session.status === 'Cancelled' || session.status === 'Completed') continue
    if (!dayjs(session.endDateTime).isAfter(now)) continue
    if (!best || dayjs(session.startDateTime).isBefore(dayjs(best.startDateTime))) best = session
  }
  return best
}

/** 7 cột ngày bắt đầu từ hôm nay, mỗi buổi có trạng thái đã dạy / buổi kế tiếp / sắp tới / đã hủy. */
export function buildWeekStrip<T extends DashboardSession>(sessions: readonly T[], now: Dayjs, days = 7): WeekDay<T>[] {
  const today = now.startOf('day')
  const next = nextSession(sessions, now)
  const columns: WeekDay<T>[] = Array.from({ length: days }, (_, index) => {
    const date = today.add(index, 'day')
    return { key: date.format('YYYY-MM-DD'), date, isToday: index === 0, sessions: [] }
  })
  const byKey = new Map(columns.map(column => [column.key, column]))
  for (const session of sessions) {
    const start = dayjs(session.startDateTime)
    const end = dayjs(session.endDateTime)
    const column = byKey.get(start.format('YYYY-MM-DD'))
    if (!column) continue
    column.sessions.push({ session, start, end, state: session === next ? 'next' : sessionState(session, end, now) })
  }
  for (const column of columns) column.sessions.sort((left, right) => left.start.valueOf() - right.start.valueOf())
  return columns
}

/** Buổi kế tiếp của từng lớp. */
export function nextSessionByClass<T extends DashboardSession>(sessions: readonly T[], now: Dayjs) {
  const groups = new Map<string, T[]>()
  for (const session of sessions) {
    const list = groups.get(session.classId) ?? []
    list.push(session)
    groups.set(session.classId, list)
  }
  const result = new Map<string, T>()
  for (const [classId, list] of groups) {
    const next = nextSession(list, now)
    if (next) result.set(classId, next)
  }
  return result
}

/** "Hôm nay · 15:30", "Mai · 08:00" hoặc "T3 08/12 · 18:00". */
export function relativeSessionLabel(startDateTime: string, now: Dayjs) {
  const start = dayjs(startDateTime)
  const days = start.startOf('day').diff(now.startOf('day'), 'day')
  const clock = start.format('HH:mm')
  if (days === 0) return `Hôm nay · ${clock}`
  if (days === 1) return `Mai · ${clock}`
  return `${weekdayShort(start)} ${start.format('DD/MM')} · ${clock}`
}

/* ------------------------------------------------------------------ */
/* Bảng tổng hợp theo lớp                                               */
/* ------------------------------------------------------------------ */

export interface DashboardClassIssues {
  overdue: number
  payment: number
  review: number
  grading: number
  approval: number
}

export function emptyIssues(): DashboardClassIssues {
  return { overdue: 0, payment: 0, review: 0, grading: 0, approval: 0 }
}

/** Gom các việc cần xử lý theo lớp, để hiện nhãn trong bảng. */
export function issuesByClass(tasks: readonly DashboardTask[]) {
  const result = new Map<string, DashboardClassIssues>()
  for (const task of tasks) {
    for (const item of task.classes) {
      const issues = result.get(item.classId) ?? emptyIssues()
      issues[task.kind] += item.count
      result.set(item.classId, issues)
    }
  }
  return result
}

export function issueCount(issues: DashboardClassIssues) {
  return issues.overdue + issues.payment + issues.review + issues.grading + issues.approval
}

/**
 * Lớp có vấn đề lên đầu (quá hạn nặng nhất trước), sau đó lớp đang dạy, cuối cùng lớp đã kết thúc / nháp.
 */
export function sortClassRows<T extends { className: string; status: string; issues: DashboardClassIssues }>(rows: readonly T[]) {
  const rank = (row: T) => issueCount(row.issues) > 0 ? 0 : row.status === 'Active' ? 1 : 2
  return [...rows].sort((left, right) =>
    rank(left) - rank(right)
    || right.issues.overdue - left.issues.overdue
    || issueCount(right.issues) - issueCount(left.issues)
    || left.className.localeCompare(right.className, 'vi'))
}

/* ------------------------------------------------------------------ */
/* Danh sách buổi của một lớp + điểm danh                               */
/* ------------------------------------------------------------------ */

export interface ClassSessionItem<T extends DashboardSession = DashboardSession> {
  session: T
  state: Exclude<WeekSessionState, 'next'>
  start: Dayjs
  end: Dayjs
}

/** Các buổi của lớp trong khoảng [start, end), mới nhất trước, kèm số đếm theo trạng thái. */
export function classSessionList<T extends DashboardSession>(sessions: readonly T[], classId: string, range: DashboardRange, now: Dayjs) {
  const from = dayjs(range.start)
  const to = dayjs(range.end)
  const items: ClassSessionItem<T>[] = sessions
    .filter(session => session.classId === classId)
    .map(session => {
      const start = dayjs(session.startDateTime)
      const end = dayjs(session.endDateTime)
      return { session, start, end, state: sessionState(session, end, now) }
    })
    .filter(item => !item.start.isBefore(from) && item.start.isBefore(to))
    .sort((left, right) => right.start.valueOf() - left.start.valueOf())
  const counts = { done: 0, upcoming: 0, cancelled: 0 }
  for (const item of items) counts[item.state] += 1
  return { items, counts }
}

export interface AttendanceSplit {
  present: string[]
  absent: string[]
  unmarked: string[]
  /** Chưa ai được điểm danh (buổi chưa mở điểm danh hoặc mọi trạng thái đều trống). */
  notTaken: boolean
}

export function splitAttendance(sheet: { hasOpened: boolean; students: readonly { fullName: string; status: string | null }[] }): AttendanceSplit {
  const present: string[] = []
  const absent: string[] = []
  const unmarked: string[] = []
  for (const student of sheet.students) {
    if (student.status === 'Present') present.push(student.fullName)
    else if (student.status === 'Absent') absent.push(student.fullName)
    else unmarked.push(student.fullName)
  }
  return { present, absent, unmarked, notTaken: !sheet.hasOpened || present.length + absent.length === 0 }
}
