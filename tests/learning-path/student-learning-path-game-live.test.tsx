import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { App } from 'antd'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { learningPathApi } from '@/features/learning-path/api/learningPath.api'
import StudentLearningPathPage from '@/features/learning-path/pages/StudentLearningPathPage'
import {
  gameFor,
  mapPosition,
  toMatchingExercise,
  toQuizExercise,
  toStudentState,
  remainingTimeLabel,
} from '@/features/learning-path/utils/liveStudentGame'
import { initialStudentLearningPathState } from '@/features/learning-path/data/studentLearningPathData'
import { activity, detail, stage, summary } from './fixtures'

vi.mock('@/features/learning-path/api/learningPath.api', () => ({
  learningPathApi: {
    listMine: vi.fn(),
    getMine: vi.fn(),
    checkActivity: vi.fn(),
    submitActivity: vi.fn(),
    getDueFlashcards: vi.fn(),
    getReport: vi.fn(),
  },
}))
vi.mock('@/shared/components/question-content/AssignmentRichContent', () => ({
  AssignmentRichContent: ({ content }: { content: string }) => <span>{content}</span>,
}))

const quiz = activity({
  activityId: 'quiz-1',
  kind: 'QUIZ',
  title: 'Luyện Nhận biết: Bài A',
  status: 'AVAILABLE',
  content: {
    questions: [
      { id: 'q1', type: 'MCQ', level: 'Recognize', content: '1 + 1 = ?', hints: [], options: [{ id: 'o1', content: '2' }, { id: 'o2', content: '3' }] },
    ],
  },
})
const test = activity({ activityId: 'cp', orderIndex: 2, kind: 'CHECKPOINT', title: 'Kiểm tra chặng', passThresholdPercent: 80 })
const path = detail([stage({ stageId: 'lesson', title: 'Bài A', activities: [quiz, test] })])

function renderPage(url = '/student/learning-path?classId=class-1') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <App>
        <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
      </App>
    </QueryClientProvider>
  )
  return render(<StudentLearningPathPage />, { wrapper })
}

beforeEach(() => {
  window.localStorage.clear()
  Element.prototype.scrollIntoView = vi.fn()
  vi.mocked(learningPathApi.listMine).mockResolvedValue([summary()])
  vi.mocked(learningPathApi.getMine).mockResolvedValue(path)
  vi.mocked(learningPathApi.checkActivity).mockResolvedValue([
    { itemId: 'q1', correct: true, correctOptionIds: ['o1'], correctStatements: null, correctRightId: null, explanation: 'Vì 1 + 1 = 2' },
  ])
  vi.mocked(learningPathApi.submitActivity).mockResolvedValue({
    activityId: 'quiz-1', scorePercent: 100, passed: null, status: 'COMPLETED', attemptCount: 1, attemptsLeft: 0,
    items: [{ itemId: 'q1', correct: true, earned: 1 }], nextActivityId: 'cp', pathStatus: 'PUBLISHED', revealedContent: null, planChanges: [],
  })
})

describe('student game screen on real data', () => {
  it('maps the API path onto the map, plays the quiz with /check and records it with /submit', async () => {
    renderPage()
    // Even with a single path, the list screen opens first so the student can switch classes.
    fireEvent.click(await screen.findByRole('button', { name: /Lộ trình Toán: Phương trình bậc hai/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Chặng 1: Bài A/ }))
    fireEvent.click(screen.getByRole('button', { name: /Xem thông tin/ }))
    // Every task has one game: a one-question quiz is played as Quiz (Bingo needs 3 cells, Đúng / Sai is gone).
    expect(screen.queryByRole('button', { name: /Bingo/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Đúng \/ Sai/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Quiz trắc nghiệm/ }))

    expect(await screen.findByText('1 + 1 = ?')).toBeInTheDocument()
    fireEvent.click(screen.getByText('2'))
    await waitFor(() =>
      expect(learningPathApi.checkActivity).toHaveBeenCalledWith('quiz-1', { answers: [{ questionId: 'q1', selectedOptionIds: ['o1'] }] }),
    )
    expect(await screen.findByText('Vì 1 + 1 = 2')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Hoàn thành/ }))
    await waitFor(() =>
      expect(learningPathApi.submitActivity).toHaveBeenCalledWith('quiz-1', { answers: [{ questionId: 'q1', selectedOptionIds: ['o1'] }] }),
    )
  })

  it('says so when the class has no path', async () => {
    renderPage('/student/learning-path?classId=class-9')
    expect(await screen.findByText('Thầy/cô chưa giao lộ trình nào cho em ở lớp này.')).toBeInTheDocument()
  })
})

describe('live adapter', () => {
  it('maps stages, tasks and progress without leaking answers', () => {
    const state = toStudentState(path, initialStudentLearningPathState, 'Khang')
    expect(state.title).toBe('Lộ trình Toán: Phương trình bậc hai')
    expect(state.stages).toHaveLength(1)
    expect(state.stages[0].tasks.map((t) => [t.id, t.type])).toEqual([['quiz-1', 'practice'], ['cp', 'exam']])
    expect(state.stages[0].tasks[1].criteria).toContain('Đạt từ 80% để qua')

    const exercise = toQuizExercise(quiz, 'Bài A')
    expect(exercise.questions[0]).toMatchObject({ prompt: '1 + 1 = ?', options: ['2', '3'], correctIndex: -1 })
    expect(exercise.optionIds.q1).toEqual(['o1', 'o2'])
  })

  it('counts the time left until the end date, not the whole length', () => {
    // A 4-week path ending 15/12 has 9 days left on 7/12 (both days counted).
    expect(remainingTimeLabel('2026-12-15', 4, '2026-12-07')).toBe('9 ngày')
    expect(remainingTimeLabel('2026-12-15', 4, '2026-12-15')).toBe('1 ngày')
    expect(remainingTimeLabel('2026-12-15', 4, '2026-12-16')).toBe('Đã hết hạn')
    expect(remainingTimeLabel('2026-12-31', 4, '2026-12-03')).toBe('4 tuần')
    expect(remainingTimeLabel(null, 4, '2026-12-03')).toBe('4 tuần')
  })

  it('chooses the screen by kind and pages matching items', () => {
    expect(gameFor(quiz)).toBe('quiz')
    expect(gameFor(test)).toBe('exam')
    expect(gameFor(activity({ kind: 'QUIZ', content: { questions: [{ ...quiz.content.questions![0], type: 'TRUE_FALSE' }] } }))).toBe('exam')
    const left = Array.from({ length: 7 }, (_, i) => ({ id: `l${i}`, text: `L${i}` }))
    const matching = toMatchingExercise(activity({ kind: 'MATCHING', content: { left, right: [{ id: 'r', text: 'R' }] } }), 'Bài A')
    expect(matching.pages.map((p) => p.leftItems.length)).toEqual([3, 4])
    expect(matching.pages[0].leftItems.every((i) => i.correctRightId === '')).toBe(true)
    expect(mapPosition(0, 3)).toEqual({ left: '5.5%', top: '66.5%' })
  })
})
