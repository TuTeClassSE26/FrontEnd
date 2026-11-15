import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { subscriptionsApi } from '@/features/subscriptions/api/subscriptions.api'
import { AiCreditMeter } from '@/features/subscriptions/components/AiCreditMeter'
import { mapSubscriptionPlan } from '@/features/subscriptions/services/subscriptionMapper'

vi.mock('@/features/subscriptions/api/subscriptions.api', () => ({ subscriptionsApi: { aiCredits: vi.fn() } }))

function renderMeter() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}><AiCreditMeter /></QueryClientProvider>)
}

beforeEach(() => vi.resetAllMocks())

describe('AI credits for teachers', () => {
  it('shows the credits left in the current period, including held credits', async () => {
    vi.mocked(subscriptionsApi.aiCredits).mockResolvedValue({
      teacherSubscriptionId: 'p1', planCode: 'Monthly', startsAt: '2026-11-01T00:00:00Z', endsAt: '2026-12-01T00:00:00Z',
      limit: 20000, used: 4500, reserved: 500, available: 15000,
    })

    renderMeter()

    expect(await screen.findByText('Điểm AI còn lại')).toBeInTheDocument()
    expect(screen.getByText('15.000 / 20.000')).toBeInTheDocument()
    expect(screen.getByText(/500 điểm đang được giữ/)).toBeInTheDocument()
  })

  it('renders nothing without an active AI period', async () => {
    vi.mocked(subscriptionsApi.aiCredits).mockResolvedValue(null)

    const { container } = renderMeter()

    await vi.waitFor(() => expect(subscriptionsApi.aiCredits).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })

  it('lists the plan credit quota on plan cards', () => {
    const view = mapSubscriptionPlan({
      code: 'Yearly', name: 'Năm', priceVnd: 990000, durationMonths: 12, allowsAi: true, isAvailable: true, aiCreditQuota: 240000,
    })

    expect(view.features).toContain('240.000 điểm AI cho cả chu kỳ gói')
  })
})
