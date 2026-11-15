import { App, Button, Empty, InputNumber, Progress, Skeleton, Space, Switch, Table, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useEffect, useState } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { formatCurrency } from '@/shared/utils/formatCurrency'
import { formatDate } from '@/shared/utils/formatDate'
import { adminApi } from '../api/admin.api'
import { useAdminMutation, useAdminPlans, useAdminTeacherCredits } from '../hooks/useAdmin'
import type { AdminAiCreditBalance, AdminServicePlan } from '../types/admin.types'

const credits = (value: number) => value.toLocaleString('vi-VN')

const PLAN_NAMES: Record<string, string> = { Monthly: 'Gói Tháng', Yearly: 'Gói Năm' }

/** Credit usage bar shared by the teacher drawer. */
export function AiCreditUsage({ balance }: { balance: AdminAiCreditBalance }) {
  const spent = balance.used + balance.reserved
  const percent = balance.limit > 0 ? Math.min(100, Math.round((spent / balance.limit) * 100)) : 100
  return (
    <div>
      <Progress percent={percent} showInfo={false} status={balance.available === 0 ? 'exception' : 'normal'} />
      <Typography.Text type="secondary" style={{ fontSize: 13 }}>
        Còn <strong>{credits(balance.available)}</strong> / {credits(balance.limit)} điểm · đã dùng {credits(balance.used)}
        {balance.reserved > 0 ? ` · đang giữ ${credits(balance.reserved)}` : ''}
      </Typography.Text>
      <div style={{ color: '#58708e', fontSize: 12 }}>
        {PLAN_NAMES[balance.planCode] ?? balance.planCode}: {formatDate(balance.startsAt)} – {formatDate(balance.endsAt)}
      </div>
    </div>
  )
}

/** Teacher drawer section: view and change the credit limit of the active period. */
export function TeacherAiCreditsSection({ userId }: { userId: string }) {
  const { message } = App.useApp()
  const { data, isLoading, error } = useAdminTeacherCredits(userId)
  const [limit, setLimit] = useState<number | null>(null)
  const mutation = useAdminMutation((value: number) => adminApi.setTeacherCredits(userId, value))

  useEffect(() => { setLimit(data?.limit ?? null) }, [data?.limit])

  if (isLoading) return <Skeleton active paragraph={{ rows: 2 }} />
  if (error) return <Typography.Text type="danger">{getApiErrorMessage(error, 'Không tải được điểm AI.')}</Typography.Text>
  if (!data) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có gói AI còn hiệu lực" />

  const save = async () => {
    if (limit === null) return
    try {
      await mutation.mutateAsync(limit)
      message.success('Đã cập nhật hạn mức điểm AI.')
    } catch (err) {
      message.error(getApiErrorMessage(err, 'Không thể cập nhật hạn mức điểm AI.'))
    }
  }

  const adjust = (delta: number) => setLimit((current) => Math.max(0, (current ?? data.limit) + delta))

  return (
    <Space direction="vertical" size={10} style={{ width: '100%' }}>
      <AiCreditUsage balance={data} />
      <Space wrap size={6}>
        <InputNumber
          min={0}
          max={100_000_000}
          step={1000}
          value={limit}
          onChange={(value) => setLimit(value)}
          formatter={(value) => `${value ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
          parser={(value) => Number((value ?? '').replace(/\./g, ''))}
          aria-label="Hạn mức điểm AI"
          style={{ width: 150 }}
        />
        <Button size="small" onClick={() => adjust(-5000)}>-5.000</Button>
        <Button size="small" onClick={() => adjust(5000)}>+5.000</Button>
        <Button size="small" onClick={() => adjust(20000)}>+20.000</Button>
        <Button type="primary" size="small" loading={mutation.isPending} disabled={limit === null || limit === data.limit} onClick={save}>
          Lưu
        </Button>
      </Space>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        Chỉ áp dụng cho chu kỳ gói hiện tại của giáo viên này.
      </Typography.Text>
    </Space>
  )
}

type PlanDraft = { priceVnd: number; isAvailable: boolean; aiCreditQuota: number }

/** Billing tab: price, availability and AI credit quota per plan. */
export function PlansTab() {
  const { message } = App.useApp()
  const { data, isLoading, error } = useAdminPlans()
  const [drafts, setDrafts] = useState<Record<string, PlanDraft>>({})
  const mutation = useAdminMutation((v: { code: string; draft: PlanDraft }) => adminApi.updatePlan(v.code, v.draft))

  const plans = (data ?? []).filter((plan) => plan.code !== 'Free')
  const draftOf = (plan: AdminServicePlan): PlanDraft =>
    drafts[plan.code] ?? { priceVnd: plan.priceVnd, isAvailable: plan.isAvailable, aiCreditQuota: plan.aiCreditQuota }
  const change = (plan: AdminServicePlan, patch: Partial<PlanDraft>) =>
    setDrafts((current) => ({ ...current, [plan.code]: { ...draftOf(plan), ...patch } }))

  const save = async (plan: AdminServicePlan) => {
    try {
      await mutation.mutateAsync({ code: plan.code, draft: draftOf(plan) })
      setDrafts(({ [plan.code]: _saved, ...rest }) => rest)
      message.success(`Đã lưu ${PLAN_NAMES[plan.code] ?? plan.name}.`)
    } catch (err) {
      message.error(getApiErrorMessage(err, 'Không thể lưu gói.'))
    }
  }

  const columns: ColumnsType<AdminServicePlan> = [
    { title: 'Gói', key: 'name', render: (_, plan) => <div><strong>{PLAN_NAMES[plan.code] ?? plan.name}</strong><div style={{ color: '#58708e', fontSize: 12 }}>{plan.durationMonths} tháng</div></div> },
    {
      title: 'Giá (VND)',
      key: 'price',
      render: (_, plan) => (
        <InputNumber min={0} max={1_000_000_000} step={10000} value={draftOf(plan).priceVnd} style={{ width: 150 }}
          aria-label="Giá gói" onChange={(value) => change(plan, { priceVnd: value ?? 0 })} />
      ),
    },
    {
      title: 'Điểm AI mỗi chu kỳ',
      key: 'quota',
      render: (_, plan) => (
        <InputNumber min={0} max={100_000_000} step={1000} value={draftOf(plan).aiCreditQuota} style={{ width: 150 }}
          aria-label="Điểm AI mỗi chu kỳ" onChange={(value) => change(plan, { aiCreditQuota: value ?? 0 })} />
      ),
    },
    {
      title: 'Mở bán',
      key: 'available',
      render: (_, plan) => (
        <Switch checked={draftOf(plan).isAvailable} aria-label="Mở bán" onChange={(checked) => change(plan, { isAvailable: checked })} />
      ),
    },
    {
      title: '',
      key: 'save',
      render: (_, plan) => (
        <Button type="primary" size="small" disabled={!drafts[plan.code]} loading={mutation.isPending} onClick={() => save(plan)}>Lưu</Button>
      ),
    },
  ]

  return (
    <>
      <div className="admin-page__toolbar">
        <Typography.Text type="secondary">
          Điểm AI cấp cho mỗi lần mua gói và dùng trong cả chu kỳ gói. Thay đổi chỉ áp dụng cho đơn mua mới; muốn đổi
          điểm của một giáo viên đang dùng gói, mở chi tiết giáo viên ở trang Người dùng. Giá hiện tại:{' '}
          {plans.map((plan) => `${PLAN_NAMES[plan.code] ?? plan.name} ${formatCurrency(plan.priceVnd)}`).join(', ') || '—'}.
        </Typography.Text>
      </div>
      <div className="admin-page__table">
        <Table<AdminServicePlan>
          rowKey="code"
          columns={columns}
          dataSource={plans}
          loading={isLoading}
          pagination={false}
          locale={{ emptyText: error ? getApiErrorMessage(error, 'Không tải được danh sách gói.') : 'Chưa có gói nào' }}
          scroll={{ x: 'max-content' }}
        />
      </div>
    </>
  )
}
