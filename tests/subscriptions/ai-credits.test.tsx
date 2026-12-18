import { render, renderHook, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { subscriptionsApi } from '@/features/subscriptions/api/subscriptions.api'
import { AiCreditEstimate, useAiCreditEstimate } from '@/features/subscriptions'
import { AiCreditMeter } from '@/features/subscriptions/components/AiCreditMeter'
import { mapSubscriptionPlan } from '@/features/subscriptions/services/subscriptionMapper'

vi.mock('@/features/subscriptions/api/subscriptions.api', () => ({ subscriptionsApi: { aiCredits: vi.fn(), estimateAiCredits: vi.fn() } }))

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

  it('estimates credits for the generated question count and flags a short balance', async () => {
    vi.mocked(subscriptionsApi.estimateAiCredits).mockResolvedValue({
      feature: 'AssignmentGenerate', units: 20, estimatedCredits: 1500, available: 900,
    })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>

    const { result } = renderHook(() => useAiCreditEstimate('AssignmentGenerate', 20), { wrapper })

    await waitFor(() => expect(result.current.insufficient).toBe(true))
    expect(subscriptionsApi.estimateAiCredits).toHaveBeenCalledWith('AssignmentGenerate', 20)
    render(<MemoryRouter><AiCreditEstimate estimate={result.current.estimate} /></MemoryRouter>)
    expect(screen.getByText(/Không đủ điểm AI: cần khoảng 1\.500 điểm, còn 900 điểm/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'mua thêm điểm AI' })).toHaveAttribute('href', '/teacher/subscriptions')
  })

  it('does not ask for an estimate before any question is planned', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>

    const { result } = renderHook(() => useAiCreditEstimate('AssignmentGenerate', 0), { wrapper })

    await new Promise((resolve) => setTimeout(resolve, 450))
    expect(subscriptionsApi.estimateAiCredits).not.toHaveBeenCalled()
    expect(result.current.insufficient).toBe(false)
  })

  it('shows the estimate and balance when credits are enough, or the plan requirement without a plan', () => {
    const { rerender } = render(<MemoryRouter><AiCreditEstimate estimate={{ feature: 'AssignmentGenerate', units: 10, estimatedCredits: 900, available: 15000 }} /></MemoryRouter>)
    expect(screen.getByText('Ước tính khoảng 900 điểm AI · còn 15.000 điểm')).toBeInTheDocument()

    rerender(<MemoryRouter><AiCreditEstimate estimate={{ feature: 'AssignmentGenerate', units: 10, estimatedCredits: 900, available: null }} /></MemoryRouter>)
    expect(screen.getByText('Cần gói Tháng hoặc Năm còn hiệu lực để dùng AI.')).toBeInTheDocument()
  })
})
