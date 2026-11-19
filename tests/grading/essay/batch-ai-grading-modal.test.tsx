import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BatchAiGradingModal } from '@/features/grading/components/teacher/BatchAiGradingModal'

const getGrading = vi.fn()
const estimateAiCredits = vi.fn()
const generateRubricsBatchApi = vi.fn()

vi.mock('@/features/grading/api/teacherGrading.api', () => ({
  teacherGradingApi: { getGrading: (...args: unknown[]) => getGrading(...args) },
}))

vi.mock('@/features/grading/api/essayGrading.api', () => ({
  generateRubricsBatchApi: (...args: unknown[]) => generateRubricsBatchApi(...args),
  getRubricApi: vi.fn(async () => null),
  saveRubricApi: vi.fn(),
  confirmAndRegradeApi: vi.fn(),
}))

vi.mock('@/features/subscriptions/api/subscriptions.api', () => ({
  subscriptionsApi: { estimateAiCredits: (...args: unknown[]) => estimateAiCredits(...args) },
}))

const question = (id: string, hasRubric: boolean, type = 'ESSAY') => ({
  questionId: id,
  questionType: type,
  content: `Đề ${id}`,
  score: 2,
  options: [],
  hasRubric,
})

function renderModal(overrides: Partial<Parameters<typeof BatchAiGradingModal>[0]> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  const onStart = vi.fn()
  render(
    <BatchAiGradingModal open assignmentId="a1" submissionCount={15} onCancel={vi.fn()} onStart={onStart} {...overrides} />,
    { wrapper },
  )
  return { onStart }
}

describe('BatchAiGradingModal', () => {
  beforeEach(() => {
    getGrading.mockReset()
    generateRubricsBatchApi.mockReset()
    estimateAiCredits.mockReset()
    estimateAiCredits.mockImplementation(async (feature: string, units: number) => ({
      feature,
      units,
      estimatedCredits: feature === 'RubricBatchGenerate' ? 100 + 300 * units : 300 + 100 * units,
      available: 20_000,
    }))
  })
  afterEach(cleanup)

  it('splits essay questions into with and without rubric and shows the credit estimate', async () => {
    getGrading.mockResolvedValue({
      questions: [question('q1', true), question('q2', false), question('q3', true, 'MULTIPLE_CHOICE'), question('q4', true), question('q5', false)],
    })
    renderModal()

    expect(await screen.findByText('2 câu đã có barem')).toBeTruthy()
    expect(screen.getByText(/2 câu chưa có barem/)).toBeTruthy()
    expect(screen.getByText(/Câu 1, Câu 4/)).toBeTruthy()
    expect(screen.getByText(/Câu 2, Câu 5/)).toBeTruthy()
    // generate: 100 + 300 × 2 = 700; grade: (300 + 100 × 2) × 15 = 7.500
    expect(await screen.findByText(/700 điểm/)).toBeTruthy()
    expect(await screen.findByText(/7\.500 điểm/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Tạo barem cho 2 câu/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Chấm 2 câu đã có barem/ })).toBeTruthy()
  })

  it('offers only the plain start button when every essay has a rubric', async () => {
    getGrading.mockResolvedValue({ questions: [question('q1', true), question('q2', true)] })
    const { onStart } = renderModal()

    const start = await screen.findByRole('button', { name: /Bắt đầu/ })
    expect(screen.queryByRole('button', { name: /Tạo barem/ })).toBeNull()
    await waitFor(() => expect((start as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(start)
    expect(onStart).toHaveBeenCalledTimes(1)
  })

  it('disables creating rubrics when the balance cannot cover the estimate', async () => {
    estimateAiCredits.mockImplementation(async (feature: string, units: number) => ({
      feature,
      units,
      estimatedCredits: 100 + 300 * units,
      available: 50,
    }))
    getGrading.mockResolvedValue({ questions: [question('q1', false)] })
    renderModal()

    const create = await screen.findByRole('button', { name: /Tạo barem cho 1 câu/ })
    await waitFor(() => expect((create as HTMLButtonElement).disabled).toBe(true))
    expect(generateRubricsBatchApi).not.toHaveBeenCalled()
  })
})
