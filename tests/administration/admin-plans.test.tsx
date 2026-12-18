import { render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '@/features/administration/api/admin.api'
import { AdminPlanPerformance, buildPlanRows } from '@/features/administration/components/AdminPlanPerformance'
import {
  CreditCell, PlanExpiry, PlanTag, creditPercentLeft, daysLeft,
} from '@/features/administration/components/AdminPlanColumns'
import type { AdminPlanSummary, AdminRevenueReport as RevenueReport, AdminUser } from '@/features/administration/types/admin.types'

vi.mock('@/features/administration/api/admin.api', () => ({ adminApi: { revenueReport: vi.fn() } }))

const user = (patch: Partial<AdminUser> = {}): AdminUser => ({
  userId: 'u1', fullName: 'Nguyễn A', email: 'a@x.vn', phone: null, avatarUrl: null, roleName: 'Teacher',
  status: 'Active', emailVerified: true, createdAt: '2026-10-01T00:00:00Z', lastLoginAt: null, ...patch,
})

const report: RevenueReport = {
  month: '2026-11',
  usdToVndRate: 25500,
  rows: [
    { planCode: 'Monthly', paidOrders: 4, revenueVnd: 400000, aiCostUsd: 2, aiCostVnd: 51000, marginVnd: 349000 },
    { planCode: 'Yearly', paidOrders: 1, revenueVnd: 1000000, aiCostUsd: 60, aiCostVnd: 1530000, marginVnd: -530000 },
  ],
  totalRevenueVnd: 1400000,
  totalAiCostVnd: 1581000,
  totalMarginVnd: -181000,
}

function renderWithClient(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

// Reset only this mock: resetAllMocks would wipe the matchMedia stub that antd tables need.
beforeEach(() => vi.mocked(adminApi.revenueReport).mockReset())

describe('plan column helpers', () => {
  it('counts whole days left, rounding up and never going negative', () => {
    const now = new Date('2026-12-17T08:00:00Z').getTime()
    expect(daysLeft('2026-12-20T07:00:00Z', now)).toBe(3)
    expect(daysLeft('2026-12-17T09:00:00Z', now)).toBe(1)
    expect(daysLeft('2026-12-10T00:00:00Z', now)).toBe(0)
  })

  it('computes the share of credits still free', () => {
    expect(creditPercentLeft(20000, 5000)).toBe(25)
    expect(creditPercentLeft(0, 0)).toBe(0)
    expect(creditPercentLeft(1000, 5000)).toBe(100)
  })

  it('shows a dash for non-teachers and a plan name for teachers', () => {
    const { rerender } = render(<PlanTag planCode={null} />)
    expect(screen.getByText('—')).toBeInTheDocument()
    rerender(<PlanTag planCode="Monthly" />)
    expect(screen.getByText('Gói Tháng')).toBeInTheDocument()
    rerender(<PlanTag planCode="Free" />)
    expect(screen.getByText('Miễn phí')).toBeInTheDocument()
  })

  it('shows credits left of the limit, and a dash when the teacher has no AI period', () => {
    const { rerender } = render(<CreditCell user={user({ aiCreditLimit: 20000, aiCreditsAvailable: 3200 })} />)
    expect(screen.getByText('3.200 / 20.000')).toBeInTheDocument()
    rerender(<CreditCell user={user({ planCode: 'Free' })} />)
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('shows no expiry for a teacher without a plan', () => {
    render(<PlanExpiry user={user({ planCode: 'Free', planEndsAt: null })} />)
    expect(screen.getByText('—')).toBeInTheDocument()
  })
})

const plans: AdminPlanSummary = {
  free: 8, monthly: 4, yearly: 1, expiringSoon: 0, lowCredits: 0,
  monthlyCreditsGranted: 80000, monthlyCreditsUsed: 20000, yearlyCreditsGranted: 240000, yearlyCreditsUsed: 120000,
}

describe('AdminPlanPerformance', () => {
  it('joins the month money with teachers and credits per plan', () => {
    const rows = buildPlanRows(plans, report)
    expect(rows.map((r) => [r.key, r.teachers, r.marginVnd])).toEqual([
      ['Free', 8, 0], ['Monthly', 4, 349000], ['Yearly', 1, -530000],
    ])
    expect(rows[0].credits).toBeNull()
    expect(rows[2].credits).toEqual({ granted: 240000, used: 120000 })
  })

  it('lists credit pack sales as their own row with revenue and no teachers or AI cost', () => {
    const withPack = { ...report, rows: [...report.rows, { planCode: 'CreditPack', paidOrders: 3, revenueVnd: 150000, aiCostUsd: 0, aiCostVnd: 0, marginVnd: 150000 }] }
    const rows = buildPlanRows(plans, withPack)
    const pack = rows.find((r) => r.key === 'CreditPack')
    expect(pack).toMatchObject({ label: 'Điểm AI mua thêm', teachers: null, orders: 3, revenueVnd: 150000, marginVnd: 150000, credits: null })
    expect(buildPlanRows(plans, report).some((r) => r.key === 'CreditPack')).toBe(false)
  })

  it('shows profit or loss per plan, including a plan whose AI costs more than it earns', async () => {
    vi.mocked(adminApi.revenueReport).mockResolvedValue(report)
    renderWithClient(<AdminPlanPerformance plans={plans} />)

    const table = await screen.findByRole('table')
    const rows = within(table).getAllByRole('row')
    expect(rows.some((row) => within(row).queryByText('Gói Tháng'))).toBe(true)
    expect(within(table).getByText(/^-530\.000/)).toBeInTheDocument()
    expect(within(table).getByText(/^349\.000/)).toBeInTheDocument()
    expect(within(table).getByText(/^-181\.000/)).toBeInTheDocument()
    expect(within(table).getByText(/50% · 120\.000\/240\.000/)).toBeInTheDocument()
    expect(screen.getByText(/25\.500đ\/USD/)).toBeInTheDocument()
    expect(screen.getByText(/38% giáo viên đang trả phí/)).toBeInTheDocument()
    expect(adminApi.revenueReport).toHaveBeenCalledWith(undefined)
  })
})
