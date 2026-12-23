import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { App } from 'antd'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { learningPathApi } from '@/features/learning-path/api/learningPath.api'
import { StudentActivityPlayer } from '@/features/learning-path/components/student/live/StudentActivityPlayers'
import { StudentLearningPathLiveScreen } from '@/features/learning-path/components/student/live/StudentLearningPathLiveScreen'
import { activity, detail, stage, summary } from './fixtures'

vi.mock('@/features/learning-path/api/learningPath.api', () => ({
  learningPathApi: {
    listMine: vi.fn(),
    getMine: vi.fn(),
    submitActivity: vi.fn(),
    getDueFlashcards: vi.fn(),
    reviewFlashcard: vi.fn(),
    getReport: vi.fn(),
  },
}))
vi.mock('@/shared/components/question-content/AssignmentRichContent', () => ({
  AssignmentRichContent: ({ content }: { content: string }) => <span>{content}</span>,
}))

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return (
    <QueryClientProvider client={client}>
      <App>{children}</App>
    </QueryClientProvider>
  )
}

const preTest = activity({
  activityId: 'pre',
  kind: 'PRE_TEST',
  title: 'Bài kiểm tra đầu vào',
  status: 'AVAILABLE',
  content: {
    questions: [
      { id: 'q1', type: 'MCQ', level: 'Recognize', content: '1 + 1 = ?', hints: [], options: [{ id: 'o1', content: '2' }, { id: 'o2', content: '3' }] },
      { id: 'q2', type: 'TRUE_FALSE', level: 'Understand', content: 'Xét mệnh đề', hints: [], options: [{ id: 's1', content: 'Mệnh đề a' }] },
    ],
  },
})
const lockedCards = activity({ activityId: 'cards', orderIndex: 2, kind: 'FLASHCARD', title: 'Ôn lý thuyết: Bài A', content: {} })

beforeEach(() => {
  vi.mocked(learningPathApi.listMine).mockResolvedValue([summary(), summary({ learningPathId: 'other', classId: 'class-2', title: 'Lớp khác' })])
  vi.mocked(learningPathApi.getMine).mockResolvedValue(
    detail([
      stage({ stageId: 'pre-stage', curriculumNodeId: null, title: 'Kiểm tra đầu vào', strategy: 'PRE_TEST', strategyLabel: 'Kiểm tra đầu vào', activities: [preTest] }),
      stage({ stageId: 'lesson', activities: [lockedCards] }),
    ]),
  )
  vi.mocked(learningPathApi.getDueFlashcards).mockResolvedValue({ learningPathId: 'path-1', today: '2026-11-16', dueCount: 0, totalCards: 0, cardsPerBox: {}, due: [] })
  vi.mocked(learningPathApi.submitActivity).mockResolvedValue({
    activityId: 'pre',
    scorePercent: 75,
    passed: true,
    status: 'COMPLETED',
    attemptCount: 1,
    attemptsLeft: 0,
    items: [{ itemId: 'q1', correct: true, earned: 1 }, { itemId: 'q2', correct: false, earned: 0.5 }],
    nextActivityId: 'cards',
    pathStatus: 'PUBLISHED',
    revealedContent: { questions: [{ ...preTest.content.questions![0], options: [{ id: 'o1', content: '2', isCorrect: true }, { id: 'o2', content: '3', isCorrect: false }], explanation: 'Vì 1 + 1 = 2' }] },
    planChanges: ['Bài "Phương trình bậc hai": Lấp lỗ hổng → Nâng cao (Đạt 100% trên 6 câu).'],
  })
})

describe('student learning path screen', () => {
  it('shows only paths of the class, plays the pre-test and shows plan changes', async () => {
    render(<StudentLearningPathLiveScreen classId="class-1" />, { wrapper })

    expect(await screen.findByRole('heading', { name: 'Lộ trình Toán: Phương trình bậc hai' })).toBeInTheDocument()
    expect(screen.queryByText('Lớp khác')).not.toBeInTheDocument()
    expect(await screen.findByText('Chặng 1: Kiểm tra đầu vào')).toBeInTheDocument()
    expect(screen.getByText('Ôn lý thuyết: Bài A')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục: Bài kiểm tra đầu vào/ }))
    const dialog = await screen.findByRole('dialog')
    const submit = within(dialog).getByRole('button', { name: 'Nộp bài' })
    expect(submit).toBeDisabled()

    fireEvent.click(within(dialog).getByText('2'))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Câu sau' }))
    fireEvent.click(within(dialog).getByText('Đúng'))
    expect(submit).toBeEnabled()
    fireEvent.click(submit)

    await waitFor(() =>
      expect(learningPathApi.submitActivity).toHaveBeenCalledWith('pre', {
        answers: [
          { questionId: 'q1', selectedOptionIds: ['o1'] },
          { questionId: 'q2', statements: { s1: true } },
        ],
      }),
    )
    expect(
      await within(dialog).findByText(
        (_, node) =>
          node?.classList.contains('lp-result-score-title') === true &&
          node.textContent?.trim() === 'Kiểm tra đầu vào: 75%',
      ),
    ).toBeInTheDocument()
    expect(within(dialog).getByText('Lộ trình đã được điều chỉnh cho em')).toBeInTheDocument()
    expect(within(dialog).getByText(/Lấp lỗ hổng → Nâng cao/)).toBeInTheDocument()
    fireEvent.click(within(dialog).getByText('Xem đáp án và lời giải'))
    expect(within(dialog).getByText('Lời giải: Vì 1 + 1 = 2')).toBeInTheDocument()
  })

  it('says so when the class has no path', async () => {
    render(<StudentLearningPathLiveScreen classId="class-9" />, { wrapper })
    expect(await screen.findByText('Thầy/cô chưa giao lộ trình nào cho em ở lớp này.')).toBeInTheDocument()
  })
})

describe('activity players', () => {
  it('flashcards: flip, rate every card, submit remembered ids', () => {
    const onSubmit = vi.fn()
    render(
      <StudentActivityPlayer
        activity={activity({ kind: 'FLASHCARD', content: {} })}
        submitting={false}
        onSubmit={onSubmit}
      />,
      { wrapper },
    )
    expect(screen.getByText(/Chưa có thẻ nào/)).toBeInTheDocument()
  })

  it('flashcards with cards', () => {
    const onSubmit = vi.fn()
    const cards = [
      { id: 'c1', knowledgeNodeId: null, front: 'Δ là gì?', back: 'b² − 4ac' },
      { id: 'c2', knowledgeNodeId: null, front: 'Vi-ét?', back: 'Tổng và tích nghiệm' },
    ]
    render(<StudentActivityPlayer activity={activity({ kind: 'FLASHCARD', content: { cards } })} submitting={false} onSubmit={onSubmit} />, { wrapper })

    const finish = screen.getByRole('button', { name: /Hoàn thành/ })
    expect(screen.getByRole('button', { name: 'Đã nhớ' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Lật thẻ' }))
    expect(screen.getByText('b² − 4ac')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Đã nhớ' }))
    expect(screen.getByText('Vi-ét?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Lật thẻ' }))
    fireEvent.click(screen.getByRole('button', { name: 'Chưa nhớ' }))
    expect(finish).toBeEnabled()
    fireEvent.click(finish)
    expect(onSubmit).toHaveBeenCalledWith({ knownCardIds: ['c1'] })
  })

  it('matching: pick left then right, submit pairs', () => {
    const onSubmit = vi.fn()
    render(
      <StudentActivityPlayer
        activity={activity({
          kind: 'MATCHING',
          content: {
            left: [{ id: 'l1', text: 'Công thức nghiệm' }, { id: 'l2', text: 'Vi-ét' }],
            right: [{ id: 'r2', text: 'Tổng và tích' }, { id: 'r1', text: 'Dùng Δ' }],
          },
        })}
        submitting={false}
        onSubmit={onSubmit}
      />,
      { wrapper },
    )
    const submit = screen.getByRole('button', { name: 'Nộp bài' })
    expect(screen.getByRole('button', { name: 'Dùng Δ' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Công thức nghiệm' }))
    fireEvent.click(screen.getByRole('button', { name: 'Dùng Δ' }))
    expect(submit).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Vi-ét' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tổng và tích' }))
    fireEvent.click(submit)
    expect(onSubmit).toHaveBeenCalledWith({ matches: [{ leftId: 'l1', rightId: 'r1' }, { leftId: 'l2', rightId: 'r2' }] })
  })

  it('quiz: hints are revealed one by one', () => {
    render(
      <StudentActivityPlayer
        activity={activity({
          hintsAllowed: 2,
          content: { questions: [{ id: 'q', type: 'MCQ', level: 'Apply', content: 'Giải', options: [{ id: 'a', content: 'x' }], hints: ['Nhớ Δ', 'Tính Δ'] }] },
        })}
        submitting={false}
        onSubmit={vi.fn()}
      />,
      { wrapper },
    )
    expect(screen.queryByText(/Nhớ Δ/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Xem gợi ý 1/ }))
    expect(screen.getByText(/Nhớ Δ/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Xem gợi ý 2/ }))
    expect(screen.getByText(/Tính Δ/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Xem gợi ý/ })).not.toBeInTheDocument()
  })
})
