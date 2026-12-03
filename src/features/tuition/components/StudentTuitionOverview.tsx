import { useMemo, useState } from 'react'
import { Alert, Button, DatePicker, Select, Spin, Table } from 'antd'
import { CheckCircleOutlined, ClockCircleOutlined, ExclamationCircleOutlined, WalletOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { barCursor, chartTooltipStyle } from '@/shared/utils/chartTheme'
import { useAccessibleTuitionInvoices } from '../hooks/useTuition'
import { money, periodLabel } from '../utils/tuitionPresentation'
import {
  inTuitionRange,
  tuitionChartRows,
  tuitionRange,
  weekLabel,
  type TuitionRangeMode,
} from '../utils/studentTuitionRange'
import { TuitionStatus } from './TuitionDisplay'
import { StudentTuitionPaymentModal } from './StudentTuitionPaymentModal'
import type { TuitionInvoice } from '../types/tuition.types'
import '../tuition.css'

type StatusFilter = 'all' | 'due' | 'overdue' | 'pending' | 'paid' | 'estimate'

const statusFilterOptions: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả trạng thái' },
  { value: 'due', label: 'Chưa nộp' },
  { value: 'overdue', label: 'Quá hạn' },
  { value: 'pending', label: 'Chờ giáo viên xác nhận' },
  { value: 'paid', label: 'Đã nộp' },
  { value: 'estimate', label: 'Tạm tính' },
]

const rangeModes: { value: TuitionRangeMode; label: string }[] = [
  { value: 'all', label: 'Tất cả thời gian' },
  { value: 'week', label: 'Theo tuần' },
  { value: 'month', label: 'Theo tháng' },
  { value: 'custom', label: 'Khoảng thời gian' },
]

const chartSeries = [
  { key: 'paid', name: 'Đã đóng', color: '#18a66a' },
  { key: 'pending', name: 'Chờ xác nhận', color: '#2876ef' },
  { key: 'unpaid', name: 'Chưa đóng', color: '#ea580c' },
] as const

const isEstimate = (invoice: TuitionInvoice) => invoice.status === 'Draft' || invoice.status === 'Review'
const isOverdue = (invoice: TuitionInvoice) => invoice.status === 'Unpaid' && invoice.isOverdue

function matchesStatus(invoice: TuitionInvoice, filter: StatusFilter) {
  if (filter === 'due') return invoice.status === 'Unpaid'
  if (filter === 'overdue') return isOverdue(invoice)
  if (filter === 'pending') return invoice.status === 'Pending'
  if (filter === 'paid') return invoice.status === 'Paid'
  if (filter === 'estimate') return isEstimate(invoice)
  return true
}

/** Debts first (overdue, then unpaid by due date), then reported transfers, estimates and paid ones. */
function rank(invoice: TuitionInvoice) {
  if (isOverdue(invoice)) return 0
  if (invoice.status === 'Unpaid') return 1
  if (invoice.status === 'Pending') return 2
  if (isEstimate(invoice)) return 3
  return 4
}

function compareInvoices(left: TuitionInvoice, right: TuitionInvoice) {
  const byRank = rank(left) - rank(right)
  if (byRank !== 0) return byRank
  if (rank(left) <= 2) return Date.parse(left.dueDate) - Date.parse(right.dueDate)
  return right.year - left.year || right.month - left.month || left.className.localeCompare(right.className, 'vi')
}

function dueText(invoice: TuitionInvoice) {
  if (isEstimate(invoice)) return 'Chưa phát hành'
  const due = dayjs(invoice.dueDate)
  return due.isValid() ? due.format('DD/MM/YYYY') : '—'
}

const sum = (invoices: TuitionInvoice[]) => invoices.reduce((total, invoice) => total + invoice.amount, 0)

interface StudentTuitionOverviewProps {
  /** Selected class from the page URL; null shows every class. */
  classId: string | null
}

/** The student's tuition page: what is owed, what is overdue, how to pay, and the invoice history. */
export function StudentTuitionOverview({ classId }: StudentTuitionOverviewProps) {
  const query = useAccessibleTuitionInvoices()
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [openInvoiceId, setOpenInvoiceId] = useState<string | null>(null)
  const [rangeMode, setRangeMode] = useState<TuitionRangeMode>('all')
  const [anchor, setAnchor] = useState<Dayjs>(() => dayjs())
  const [custom, setCustom] = useState<[Dayjs, Dayjs]>(() => [dayjs().subtract(2, 'month').startOf('month'), dayjs().endOf('day')])
  const range = useMemo(() => tuitionRange(rangeMode, anchor, custom), [anchor, custom, rangeMode])

  const scoped = useMemo(
    () => (query.data ?? []).filter(invoice => !classId || invoice.classId === classId),
    [classId, query.data],
  )
  // The figures and the to-pay list always cover every open debt, whatever the time filter.
  const due = scoped.filter(invoice => invoice.status === 'Unpaid')
  const overdue = due.filter(invoice => invoice.isOverdue)
  const pending = scoped.filter(invoice => invoice.status === 'Pending')
  const paid = scoped.filter(invoice => invoice.status === 'Paid')
  const estimates = scoped.filter(isEstimate)
  const toPay = [...due, ...pending].sort(compareInvoices)
  const nextDue = due.filter(invoice => !invoice.isOverdue).sort(compareInvoices)[0]

  // The chart and the invoice table follow the time filter.
  const inRange = useMemo(() => scoped.filter(invoice => inTuitionRange(invoice, range)), [range, scoped])
  const chartRows = useMemo(() => tuitionChartRows(scoped, range), [range, scoped])
  const issuedInRange = inRange.filter(invoice => !isEstimate(invoice))
  const rows = useMemo(
    () => inRange.filter(invoice => matchesStatus(invoice, statusFilter)).sort(compareInvoices),
    [inRange, statusFilter],
  )

  const openInvoice = scoped.find(invoice => invoice.invoiceId === openInvoiceId)

  // Switching to a custom range starts from the period being viewed, so the numbers do not jump.
  function changeRangeMode(next: TuitionRangeMode) {
    if (next === 'custom' && rangeMode !== 'custom' && range.start && range.end) setCustom([range.start, range.end])
    setRangeMode(next)
  }

  if (query.isLoading) {
    return <div className="student-tuition-overview__state"><Spin size="large" /><span>Đang tải học phí...</span></div>
  }
  if (query.isError) {
    return (
      <Alert
        type="error"
        showIcon
        message="Không tải được học phí"
        action={<Button onClick={() => void query.refetch()}>Thử lại</Button>}
      />
    )
  }

  return (
    <div className="student-tuition-overview">
      <section className="student-tuition-overview__figures" aria-label="Tổng quan học phí">
        <article className="student-tuition-figure">
          <span className="student-tuition-figure__icon"><WalletOutlined /></span>
          <small>Cần đóng</small>
          <strong>{money(sum(due))}</strong>
          <p>{due.length === 0
            ? 'Không có khoản cần đóng'
            : `${due.length} khoản${nextDue ? ` · hạn gần nhất ${dueText(nextDue)}` : ''}`}</p>
        </article>
        <article className={`student-tuition-figure${overdue.length > 0 ? ' is-danger' : ''}`}>
          <span className="student-tuition-figure__icon"><ExclamationCircleOutlined /></span>
          <small>Quá hạn</small>
          <strong>{money(sum(overdue))}</strong>
          <p>{overdue.length === 0 ? 'Không có khoản quá hạn' : `${overdue.length} khoản đã quá hạn nộp`}</p>
        </article>
        <article className="student-tuition-figure is-success">
          <span className="student-tuition-figure__icon"><CheckCircleOutlined /></span>
          <small>Đã đóng</small>
          <strong>{money(sum(paid))}</strong>
          <p>{pending.length > 0
            ? `${pending.length} khoản đang chờ giáo viên xác nhận`
            : paid.length === 0 ? 'Chưa có khoản đã đóng' : `${paid.length} khoản đã được xác nhận`}</p>
        </article>
      </section>

      <section className="student-tuition-panel" aria-labelledby="student-tuition-to-pay">
        <h2 id="student-tuition-to-pay">Cần thanh toán</h2>
        {toPay.length === 0 ? (
          <p className="student-tuition-panel__empty">
            <CheckCircleOutlined /> Bạn không có khoản học phí nào cần đóng.
          </p>
        ) : (
          <ul className="student-tuition-due-list">
            {toPay.map(invoice => (
              <li key={invoice.invoiceId} className={isOverdue(invoice) ? 'is-overdue' : undefined}>
                <div className="student-tuition-due-list__info">
                  <strong>{invoice.className}</strong>
                  <span>{periodLabel(invoice)}</span>
                </div>
                <div className="student-tuition-due-list__money">
                  <strong>{money(invoice.amount)}</strong>
                  <span>
                    {invoice.status === 'Pending'
                      ? <><ClockCircleOutlined /> Chờ giáo viên xác nhận</>
                      : <>{isOverdue(invoice) ? 'Quá hạn' : 'Hạn'} {dueText(invoice)}</>}
                  </span>
                </div>
                <Button
                  type={invoice.status === 'Unpaid' ? 'primary' : 'default'}
                  onClick={() => setOpenInvoiceId(invoice.invoiceId)}
                >
                  {invoice.status === 'Unpaid' ? 'Thanh toán' : 'Xem'}
                </Button>
              </li>
            ))}
          </ul>
        )}
        {estimates.length > 0 && (
          <p className="student-tuition-panel__note">
            Có {estimates.length} khoản tạm tính ({money(sum(estimates))}) chưa phát hành, chưa cần đóng.
          </p>
        )}
      </section>

      <section className="student-tuition-panel student-tuition-chart-panel" aria-labelledby="student-tuition-chart">
        <div className="student-tuition-panel__head">
          <div>
            <h2 id="student-tuition-chart">Học phí theo thời gian</h2>
            <p className="student-tuition-panel__range">
              {range.label} · Tính theo hạn nộp · Phải đóng {money(sum(issuedInRange))} · Đã đóng {money(sum(issuedInRange.filter(invoice => invoice.status === 'Paid')))}
            </p>
          </div>
          <div className="student-tuition-range">
            <Select aria-label="Lọc thời gian" value={rangeMode} onChange={changeRangeMode} options={rangeModes} />
            {rangeMode === 'custom' && (
              <>
                <DatePicker
                  aria-label="Từ ngày"
                  placeholder="Từ ngày"
                  format="DD/MM/YYYY"
                  allowClear={false}
                  value={custom[0]}
                  disabledDate={day => day.isAfter(custom[1], 'day')}
                  onChange={value => value && setCustom([value, custom[1]])}
                />
                <DatePicker
                  aria-label="Đến ngày"
                  placeholder="Đến ngày"
                  format="DD/MM/YYYY"
                  allowClear={false}
                  value={custom[1]}
                  disabledDate={day => day.isBefore(custom[0], 'day')}
                  onChange={value => value && setCustom([custom[0], value])}
                />
              </>
            )}
            {(rangeMode === 'week' || rangeMode === 'month') && (
              <DatePicker
                aria-label={rangeMode === 'week' ? 'Chọn tuần' : 'Chọn tháng'}
                allowClear={false}
                picker={rangeMode === 'week' ? 'date' : 'month'}
                format={rangeMode === 'week' ? value => weekLabel(value) : 'MM/YYYY'}
                value={anchor}
                onChange={value => value && setAnchor(value)}
              />
            )}
          </div>
        </div>
        {chartRows.every(row => row.paid + row.pending + row.unpaid === 0) ? (
          <p className="student-tuition-panel__empty">Không có khoản học phí nào đến hạn trong khoảng này.</p>
        ) : (
          <>
            <ul className="student-tuition-chart-legend">
              {chartSeries.map(series => <li key={series.key}><i style={{ background: series.color }} />{series.name}</li>)}
            </ul>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartRows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="4 4" />
                <XAxis dataKey="label" tickLine={false} interval={chartRows.length <= 12 ? 0 : 'preserveStartEnd'} />
                <YAxis width={84} tickLine={false} axisLine={false} tickFormatter={value => Number(value).toLocaleString('vi-VN')} />
                <Tooltip {...chartTooltipStyle} cursor={barCursor} formatter={(value, name) => [money(Number(value)), name]} />
                {chartSeries.map((series, index) => (
                  <Bar
                    key={series.key}
                    dataKey={series.key}
                    name={series.name}
                    stackId="tuition"
                    fill={series.color}
                    radius={index === chartSeries.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]}
                    maxBarSize={40}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </>
        )}
      </section>

      <section className="student-tuition-panel" aria-labelledby="student-tuition-invoices">
        <div className="student-tuition-panel__head">
          <div>
            <h2 id="student-tuition-invoices">Hóa đơn</h2>
            <p className="student-tuition-panel__range">{range.label}</p>
          </div>
          <Select
            aria-label="Trạng thái học phí"
            value={statusFilter}
            onChange={setStatusFilter}
            options={statusFilterOptions}
          />
        </div>
        <Table
          className="student-tuition-table"
          rowKey="invoiceId"
          dataSource={rows}
          pagination={rows.length > 10 ? { pageSize: 10, showSizeChanger: false } : false}
          scroll={{ x: 760 }}
          locale={{
            emptyText: scoped.length === 0
              ? 'Chưa phát sinh học phí'
              : inRange.length === 0 ? 'Không có hóa đơn trong khoảng thời gian này' : 'Không có hóa đơn phù hợp',
          }}
          onRow={invoice => ({ className: isOverdue(invoice) ? 'is-overdue' : undefined })}
          columns={[
            { title: 'Lớp', dataIndex: 'className', render: (value: string) => <strong>{value}</strong> },
            { title: 'Kỳ', render: (_, invoice) => periodLabel(invoice) },
            {
              title: 'Số tiền',
              dataIndex: 'amount',
              align: 'right',
              render: (value: number, invoice) => (
                <span className="student-tuition-table__amount">
                  {money(value)}
                  {isEstimate(invoice) && <small>Tạm tính</small>}
                </span>
              ),
            },
            { title: 'Hạn nộp', align: 'center', render: (_, invoice) => dueText(invoice) },
            { title: 'Trạng thái', align: 'center', render: (_, invoice) => <TuitionStatus invoice={invoice} /> },
            {
              title: '',
              align: 'right',
              render: (_, invoice) => (
                <Button
                  size="small"
                  type={invoice.status === 'Unpaid' ? 'primary' : 'link'}
                  onClick={() => setOpenInvoiceId(invoice.invoiceId)}
                >
                  {invoice.status === 'Unpaid' ? 'Thanh toán' : 'Chi tiết'}
                </Button>
              ),
            },
          ]}
        />
      </section>

      <StudentTuitionPaymentModal
        open={Boolean(openInvoice)}
        title={openInvoice ? `Học phí ${openInvoice.className}` : undefined}
        invoices={openInvoice ? [openInvoice] : []}
        onRetry={() => void query.refetch()}
        onClose={() => setOpenInvoiceId(null)}
      />
    </div>
  )
}
