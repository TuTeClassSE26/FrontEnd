import { act, render, renderHook, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { subscriptionsApi } from '@/features/subscriptions/api/subscriptions.api'
import { TeacherSubscriptionsScreen } from '@/features/subscriptions/components/TeacherSubscriptionsScreen'
import { useTeacherSubscriptionsFlow } from '@/features/subscriptions/hooks/useTeacherSubscriptionsFlow'
import { mapSubscriptionPlan } from '@/features/subscriptions/services/subscriptionMapper'
import type { ServicePlan, SubscriptionOrder } from '@/features/subscriptions/types/subscription.types'

vi.mock('@/features/subscriptions/api/subscriptions.api', () => ({ subscriptionsApi: {
  plans: vi.fn(), mine: vi.fn(), orders: vi.fn(), create: vi.fn(), refresh: vi.fn(), cancel: vi.fn(),
} }))

const monthly: ServicePlan = { code: 'Monthly', name: 'Tháng', priceVnd: 123000, durationMonths: 1, allowsAi: true, isAvailable: true, aiCreditQuota: 20000 }
const pack: ServicePlan = { code: 'CreditPack', name: 'Điểm AI mua thêm', priceVnd: 50000, durationMonths: 0, allowsAi: false, isAvailable: true, aiCreditQuota: 5000 }
const order: SubscriptionOrder = { orderId: 'o1', orderCode: 9, planCode: 'CreditPack', amountVnd: 50000, status: 'Pending',
  checkoutUrl: null, createdAt: '2026-12-17T00:00:00Z', expiresAt: '2026-12-17T00:15:00Z', paidAt: null }

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}><MemoryRouter>{children}</MemoryRouter></QueryClientProvider>
  return renderHook(useTeacherSubscriptionsFlow, { wrapper })
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(subscriptionsApi.plans).mockResolvedValue([monthly, pack])
  vi.mocked(subscriptionsApi.mine).mockResolvedValue({ planCode: 'Monthly', allowsAi: true, endsAt: '2027-01-01T00:00:00Z', scheduled: [] })
  vi.mocked(subscriptionsApi.orders).mockResolvedValue([])
})

describe('extra AI credit pack', () => {
  it('maps the pack from server price and quota, and keeps it out of the plan cards', async () => {
    expect(mapSubscriptionPlan(pack)).toMatchObject({ code: 'credit-pack', price: '50.000đ', isAvailable: true })
    expect(mapSubscriptionPlan(pack).features[0]).toBe('5.000 điểm AI cộng vào gói đang dùng')
    const { result } = setup()
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.plans.map((p) => p.apiCode)).toEqual(['Monthly'])
    expect(result.current.creditPack?.apiCode).toBe('CreditPack')
  })

  it('buys the pack through the same order flow with its own plan code', async () => {
    vi.mocked(subscriptionsApi.create).mockResolvedValue({ ...order, checkoutUrl: 'https://example.com/x' })
    const { result } = setup()
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.selectPlan(result.current.creditPack!))
    act(() => result.current.confirmRegistration())
    await waitFor(() => expect(subscriptionsApi.create).toHaveBeenCalledWith('CreditPack', expect.any(String)))
  })

  const screenProps = {
    plans: [mapSubscriptionPlan(monthly)], loading: false, error: null, busy: false, account: null,
    onReload: vi.fn(), onConfirmRegistration: vi.fn(), selectedPlan: null, onSelectPlan: vi.fn(), onCloseRegistration: vi.fn(),
  }

  it('offers the pack to a teacher with a running plan', async () => {
    const onSelectPlan = vi.fn()
    render(<TeacherSubscriptionsScreen {...screenProps} onSelectPlan={onSelectPlan} creditPack={mapSubscriptionPlan(pack)} canBuyCreditPack />)
    await userEvent.click(screen.getByRole('button', { name: 'Mua thêm điểm' }))
    expect(onSelectPlan).toHaveBeenCalledWith(expect.objectContaining({ apiCode: 'CreditPack' }))
  })

  it('disables the pack and explains why when there is no running plan', () => {
    render(<TeacherSubscriptionsScreen {...screenProps} creditPack={mapSubscriptionPlan(pack)} canBuyCreditPack={false} />)
    expect(screen.getByRole('button', { name: 'Mua thêm điểm' })).toBeDisabled()
    expect(screen.getByText(/Cần đang có gói Tháng hoặc Năm/)).toBeInTheDocument()
  })

  it('hides the pack while it is not on sale', () => {
    render(<TeacherSubscriptionsScreen {...screenProps} creditPack={mapSubscriptionPlan({ ...pack, isAvailable: false, priceVnd: 0 })} canBuyCreditPack />)
    expect(screen.queryByRole('button', { name: 'Mua thêm điểm' })).not.toBeInTheDocument()
  })
})
