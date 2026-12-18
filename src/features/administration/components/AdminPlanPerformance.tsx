import { Alert, DatePicker, Skeleton, Table, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import { useState } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { formatCurrency } from '@/shared/utils/formatCurrency'
import { useAdminRevenueReport } from '../hooks/useAdmin'
import type { AdminPlanSummary, AdminRevenueReport } from '../types/admin.types'
import { PLAN_NAMES } from '../utils/planNames'

export interface PlanRow {
  key: 'Free' | 'Monthly' | 'Yearly' | 'CreditPack'
  label: string
  /** Teachers on the plan right now; null for the credit pack, which is bought on top of a plan. */
  teachers: number | null
  orders: number
  revenueVnd: number
  aiCostVnd: number
  aiCostUsd: number
  marginVnd: number
  /** Credits granted and used by the plan's current periods; null for the free tier, which has none. */
  credits: { granted: number; used: number } | null
}

/** Joins the month's money (report) with the teachers and credits on each plan right now (overview). */
export function buildPlanRows(plans: AdminPlanSummary, report: AdminRevenueReport): PlanRow[] {
  const money = (code: string) => report.rows.find((row) => row.planCode === code)
  const row = (key: PlanRow['key'], teachers: number | null, source: string, credits: PlanRow['credits']): PlanRow => {
    const found = money(source)
    const revenueVnd = found?.revenueVnd ?? 0
    const aiCostVnd = found?.aiCostVnd ?? 0
    return {
      key, label: PLAN_NAMES[key], teachers, credits,
      orders: found?.paidOrders ?? 0, revenueVnd, aiCostVnd, aiCostUsd: found?.aiCostUsd ?? 0, marginVnd: revenueVnd - aiCostVnd,
    }
  }
  return [
    row('Free', plans.free, 'Other', null),
    row('Monthly', plans.monthly, 'Monthly', { granted: plans.monthlyCreditsGranted, used: plans.monthlyCreditsUsed }),
    row('Yearly', plans.yearly, 'Yearly', { granted: plans.yearlyCreditsGranted, used: plans.yearlyCreditsUsed }),
    // Extra credit packs only show once something was sold in the month: they are not a plan teachers sit on.
    ...(money('CreditPack') ? [row('CreditPack', null, 'CreditPack', null)] : []),
  ]
}

export const paidShare = (plans: AdminPlanSummary) => {
  const total = plans.free + plans.monthly + plans.yearly
  return total === 0 ? 0 : Math.round(((plans.monthly + plans.yearly) / total) * 100)
}

const number = (value: number) => new Intl.NumberFormat('vi-VN').format(value)

function Margin({ value }: { value: number }) {
  return <Typography.Text type={value < 0 ? 'danger' : value > 0 ? 'success' : undefined} strong>{formatCurrency(value)}</Typography.Text>
}

function CreditBar({ credits }: { credits: PlanRow['credits'] }) {
  if (!credits || credits.granted <= 0) return <span className="admin-muted">—</span>
  const percent = Math.min(100, Math.round((credits.used / credits.granted) * 100))
  return (
    <div className="admin-planperf__credit" title={`${number(credits.used)} / ${number(credits.granted)} điểm`}>
      <div className="admin-credit__bar"><span style={{ width: `${percent}%` }} /></div>
      <small>{percent}% · {number(credits.used)}/{number(credits.granted)}</small>
    </div>
  )
}

/** One table to answer "which plan earns, which loses, and how much of what was sold is being used". */
export function AdminPlanPerformance({ plans }: { plans: AdminPlanSummary }) {
  const [month, setMonth] = useState<string | undefined>(undefined)
  const { data, isLoading, error } = useAdminRevenueReport(month)
  const rows = data ? buildPlanRows(plans, data) : []
  const teachers = plans.free + plans.monthly + plans.yearly

  const columns: ColumnsType<PlanRow> = [
    { title: 'Gói', dataIndex: 'label', render: (label: string) => <strong>{label}</strong> },
    {
      title: 'Giáo viên', key: 'teachers', align: 'right',
      render: (_, row) => row.teachers === null
        ? <span className="admin-muted">—</span>
        : <span>{number(row.teachers)} <small className="admin-muted">({teachers ? Math.round((row.teachers / teachers) * 100) : 0}%)</small></span>,
    },
    { title: 'Đơn bán', dataIndex: 'orders', align: 'right' },
    { title: 'Thu vào', dataIndex: 'revenueVnd', align: 'right', render: (value: number) => formatCurrency(value) },
    {
      title: 'Chi ra (AI)', key: 'cost', align: 'right',
      render: (_, row) => <span>{formatCurrency(row.aiCostVnd)}<small className="admin-muted admin-planperf__usd">${row.aiCostUsd.toFixed(2)}</small></span>,
    },
    { title: 'Lãi / Lỗ', dataIndex: 'marginVnd', align: 'right', render: (value: number) => <Margin value={value} /> },
    { title: 'Điểm AI đã dùng', key: 'credits', width: 210, render: (_, row) => <CreditBar credits={row.credits} /> },
  ]

  return (
    <section className="admin-card admin-panel admin-planperf" aria-label="Hiệu quả theo gói">
      <header className="admin-card__head">
        <div>
          <h2>Hiệu quả theo gói</h2>
          <span className="admin-card__sub">
            {paidShare(plans)}% giáo viên đang trả phí. Thu, chi theo tháng chọn; số giáo viên và điểm AI là hiện tại.
          </span>
        </div>
        <DatePicker
          picker="month"
          allowClear={false}
          value={dayjs(data?.month ?? month ?? undefined)}
          disabledDate={(d) => d.isAfter(dayjs(), 'month')}
          format="MM/YYYY"
          aria-label="Chọn tháng"
          onChange={(value) => setMonth(value ? value.format('YYYY-MM') : undefined)}
        />
      </header>
      {error ? <Alert type="error" showIcon title={getApiErrorMessage(error, 'Không tải được báo cáo theo gói.')} /> : null}
      {isLoading || !data ? (
        !error && <Skeleton active paragraph={{ rows: 3 }} />
      ) : (
        <>
          <Table<PlanRow>
            rowKey="key"
            columns={columns}
            dataSource={rows}
            pagination={false}
            size="small"
            scroll={{ x: 'max-content' }}
            summary={() => (
              <Table.Summary.Row>
                <Table.Summary.Cell index={0}><strong>Tổng</strong></Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="right"><strong>{number(teachers)}</strong></Table.Summary.Cell>
                <Table.Summary.Cell index={2} align="right"><strong>{rows.reduce((sum, row) => sum + row.orders, 0)}</strong></Table.Summary.Cell>
                <Table.Summary.Cell index={3} align="right"><strong>{formatCurrency(data.totalRevenueVnd)}</strong></Table.Summary.Cell>
                <Table.Summary.Cell index={4} align="right"><strong>{formatCurrency(data.totalAiCostVnd)}</strong></Table.Summary.Cell>
                <Table.Summary.Cell index={5} align="right"><Margin value={data.totalMarginVnd} /></Table.Summary.Cell>
                <Table.Summary.Cell index={6} />
              </Table.Summary.Row>
            )}
          />
          <Typography.Paragraph type="secondary" className="admin-planperf__note">
            Chi phí AI quy đổi {data.usdToVndRate.toLocaleString('vi-VN')}đ/USD. Hàng Miễn phí là chi phí AI của giáo viên không có gói tại thời điểm dùng.
          </Typography.Paragraph>
        </>
      )}
    </section>
  )
}
