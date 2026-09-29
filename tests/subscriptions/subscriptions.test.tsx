import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { subscriptionsApi } from '@/features/subscriptions/api/subscriptions.api'
import { useTeacherSubscriptionsFlow } from '@/features/subscriptions/hooks/useTeacherSubscriptionsFlow'
import { mapSubscriptionPlan } from '@/features/subscriptions/services/subscriptionMapper'
import type { ServicePlan, SubscriptionOrder } from '@/features/subscriptions/types/subscription.types'

vi.mock('@/features/subscriptions/api/subscriptions.api', () => ({ subscriptionsApi: {
  plans: vi.fn(), mine: vi.fn(), orders: vi.fn(), create: vi.fn(), refresh: vi.fn(), cancel: vi.fn(),
} }))

const monthly: ServicePlan = { code: 'Monthly', name: 'Tháng', priceVnd: 123000, durationMonths: 1, allowsAi: true, isAvailable: true }
const pending: SubscriptionOrder = { orderId: 'order-1', orderCode: 123, planCode: 'Monthly', amountVnd: 123000,
  status: 'Pending', checkoutUrl: null, createdAt: '2026-09-19T00:00:00Z', expiresAt: '2026-09-19T00:15:00Z', paidAt: null }

function setup(route = '/teacher/subscriptions') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}>{children}</MemoryRouter></QueryClientProvider>
  return renderHook(useTeacherSubscriptionsFlow, { wrapper })
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(subscriptionsApi.plans).mockResolvedValue([monthly])
  vi.mocked(subscriptionsApi.mine).mockResolvedValue({ planCode: 'Free', allowsAi: false, endsAt: null, scheduled: [] })
  vi.mocked(subscriptionsApi.orders).mockResolvedValue([])
})

describe('Subscriptions integration flow', () => {
  it('blocks a new checkout when an existing order needs review', async () => {
    vi.mocked(subscriptionsApi.orders).mockResolvedValue([{ ...pending, status: 'NeedsReview' }])
    const { result } = setup()
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.selectPlan(result.current.plans[0]))
    act(() => result.current.confirmRegistration())
    await waitFor(() => expect(result.current.error).toBeTruthy())
    expect(subscriptionsApi.create).not.toHaveBeenCalled()
  })

  it('shows an actionable error if the backend returns an invalid checkout link', async () => {
    vi.mocked(subscriptionsApi.create).mockResolvedValue({ ...pending, checkoutUrl: 'https://example.com/payment' })
    const { result } = setup()
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.selectPlan(result.current.plans[0]))
    act(() => result.current.confirmRegistration())
    await waitFor(() => expect(result.current.error?.message).toContain('Chưa mở được trang thanh toán'))
  })

  it('uses server prices and availability instead of reference prices', () => {
    expect(mapSubscriptionPlan(monthly).price).toBe('123.000đ')
    const closed = mapSubscriptionPlan({ ...monthly, isAvailable: false, priceVnd: 0 })
    expect(closed.isAvailable).toBe(false)
    expect(closed.price).toBe('Chưa mở bán')
  })

  it('reuses the request id after an ambiguous create failure', async () => {
    vi.mocked(subscriptionsApi.create).mockRejectedValueOnce(new Error('Timeout')).mockResolvedValueOnce(pending)
    const { result } = setup()
    await waitFor(() => expect(result.current.loading).toBe(false))
    act(() => result.current.selectPlan(result.current.plans[0]))
    act(() => result.current.confirmRegistration())
    await waitFor(() => expect(result.current.error).toBeTruthy())
    act(() => result.current.confirmRegistration())
    await waitFor(() => expect(result.current.selectedPlan).toBeNull())
    const calls = vi.mocked(subscriptionsApi.create).mock.calls
    expect(calls).toHaveLength(2)
    expect(calls[0][0]).toBe('Monthly')
    expect(calls[0][1]).toBe(calls[1][1])
  })

  it('verifies a return through BE without trusting status=PAID from the URL', async () => {
    vi.mocked(subscriptionsApi.orders).mockResolvedValue([pending])
    vi.mocked(subscriptionsApi.refresh).mockResolvedValue(pending)
    const { result } = setup('/teacher/subscriptions/result?orderCode=123&status=PAID')
    await waitFor(() => expect(subscriptionsApi.refresh).toHaveBeenCalledWith('order-1'))
    await waitFor(() => expect(result.current.busy).toBe(false))
    expect(result.current.mine.data?.planCode).toBe('Free')
    expect(result.current.orders.data?.[0].status).toBe('Pending')
    expect(subscriptionsApi.refresh).toHaveBeenCalledTimes(1)
  })

  it('does not cancel an order merely because the cancel return page was opened', async () => {
    vi.mocked(subscriptionsApi.orders).mockResolvedValue([pending])
    vi.mocked(subscriptionsApi.refresh).mockResolvedValue(pending)
    setup('/teacher/subscriptions/cancel?orderCode=123&cancel=true')
    await waitFor(() => expect(subscriptionsApi.refresh).toHaveBeenCalledTimes(1))
    expect(subscriptionsApi.cancel).not.toHaveBeenCalled()
  })
})
