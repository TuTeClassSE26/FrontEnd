import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { App } from 'antd'
import { describe, expect, it, vi } from 'vitest'
import { filterBank } from '@/features/learning-path/components/teacher/TeacherActivityQuestions'
import { previewGames } from '@/features/learning-path/components/teacher/ActivityGamePreview'
import { weakLessons, seriesOfWeakLessons } from '@/features/learning-path/components/teacher/TeacherLearningPathCreateForm'
import { groupStudentPaths } from '@/features/learning-path/components/student/live/StudentPathList'
import { ExamPlayer, ExamResult } from '@/features/learning-path/components/shared/ExamPlayer'
import { MatchingBoard } from '@/features/learning-path/components/shared/MatchingBoard'
import type { BankQuestionPick, LessonSuggestion, QuizQuestionView } from '@/features/learning-path/types/learningPathApi.types'
import { emptyPractice, publishGaps } from '@/features/learning-path/utils/learningPathPresentation'
import { matchingFromActivity, matchingPayload } from '@/features/learning-path/utils/matchingGame'
import { activity, detail, stage, summary } from './fixtures'

vi.mock('@/shared/components/question-content/AssignmentRichContent', () => ({
  AssignmentRichContent: ({ content }: { content: string }) => <span>{content}</span>,
}))

function mcq(n: number, answer = `Đáp án ${n}`): QuizQuestionView {
  return {
    id: `q${n}`,
    type: 'MCQ',
    level: 'Recognize',
    content: `Câu hỏi ${n}`,
    options: [
      { id: `q${n}-a`, content: answer, isCorrect: true },
      { id: `q${n}-b`, content: 'Sai', isCorrect: false },
    ],
    hints: [],
  }
}

describe('create form: lessons to improve', () => {
  const lesson = (id: string, strategy: LessonSuggestion['strategy'], series: string | null): LessonSuggestion => ({
    lessonNodeId: id,
    name: id,
    chapterName: null,
    percent: 40,
    questionCount: 5,
    recognizePercent: null,
    understandPercent: null,
    applyPercent: null,
    strategy,
    strategyLabel: '',
    reason: '',
    textbookSeriesId: series,
  })

  it('keeps remediate / consolidate lessons and opens the book that holds most of them', () => {
    const lessons = [lesson('a', 'REMEDIATE', 's2'), lesson('b', 'CONSOLIDATE', 's2'), lesson('c', 'EXTEND', 's1'), lesson('d', 'REMEDIATE', 's1')]
    expect(weakLessons(lessons).map((l) => l.lessonNodeId)).toEqual(['a', 'b', 'd'])
    expect(seriesOfWeakLessons(lessons)).toBe('s2')
    expect(seriesOfWeakLessons([lesson('c', 'EXTEND', 's1')])).toBeUndefined()
  })
})

describe('publish gaps', () => {
  it('lists every question task still short, the empty ones flagged, practice quizzes included', () => {
    const path = detail([
      stage({
        activities: [
          activity({ activityId: 'pre', kind: 'PRE_TEST', missingItemCount: 16 }),
          activity({ activityId: 'cp', kind: 'CHECKPOINT', missingItemCount: 1, content: { questions: [mcq(1)] } }),
          activity({ activityId: 'quiz', kind: 'QUIZ', missingItemCount: 2, content: { questions: [mcq(2)] } }),
          activity({ activityId: 'full', kind: 'QUIZ', missingItemCount: 0, content: { questions: [mcq(3)] } }),
          activity({ activityId: 'cards', kind: 'FLASHCARD', content: { cards: [] } }),
        ],
      }),
    ])
    expect(publishGaps(path).map((b) => [b.activity.activityId, b.reason, b.empty])).toEqual([
      ['pre', 'chưa có câu hỏi', true],
      ['cp', 'còn thiếu 1 câu', false],
      ['quiz', 'còn thiếu 2 câu', false],
    ])
    expect(emptyPractice(path).map((a) => a.activityId)).toEqual(['cards'])
  })
})

describe('bank filter', () => {
  const pick = (id: string, extra: Partial<BankQuestionPick> = {}): BankQuestionPick => ({
    bankQuestionId: id,
    knowledgeNodeId: 'k1',
    knowledgeName: 'KT1',
    level: 'Recognize',
    type: 'MCQ',
    content: id,
    options: [],
    inActivity: false,
    usedElsewhereInPath: false,
    seenByStudent: false,
    ...extra,
  })
  it('hides questions already in the task and honours the filters', () => {
    const list = [pick('in', { inActivity: true }), pick('used', { usedElsewhereInPath: true }), pick('seen', { seenByStudent: true }), pick('apply', { level: 'Apply' }), pick('ok')]
    const all = { level: 'ALL' as const, knowledgeId: null, hideUsed: false, hideSeen: false }
    expect(filterBank(list, all).map((q) => q.bankQuestionId)).toEqual(['used', 'seen', 'apply', 'ok'])
    expect(filterBank(list, { ...all, hideUsed: true, hideSeen: true }).map((q) => q.bankQuestionId)).toEqual(['apply', 'ok'])
    expect(filterBank(list, { ...all, level: 'Apply' }).map((q) => q.bankQuestionId)).toEqual(['apply'])
  })
})

describe('matching game data', () => {
  it('builds the board from a single-answer quiz and grades a pair as that answer', () => {
    const quiz = activity({ kind: 'QUIZ', content: { questions: [mcq(1), mcq(2), mcq(3)] } })
    const data = matchingFromActivity(quiz)!
    expect(data.left.map((l) => l.id)).toEqual(['q1', 'q2', 'q3'])
    expect(data.right).toHaveLength(3)
    expect(data.key).toEqual({ q1: 'q1-a', q2: 'q2-a', q3: 'q3-a' })
    expect(matchingPayload(quiz, { q1: 'q1-a' })).toEqual({ answers: [{ questionId: 'q1', selectedOptionIds: ['q1-a'] }] })
    expect(previewGames(quiz)).toEqual(['matching', 'quiz'])
  })

  it('refuses quizzes whose answers repeat and keeps MATCHING pairs as pairs', () => {
    expect(matchingFromActivity(activity({ kind: 'QUIZ', content: { questions: [mcq(1, 'x'), mcq(2, 'x')] } }))).toBeNull()
    const matching = activity({ kind: 'MATCHING', content: { left: [{ id: 'l', text: 'L' }], right: [{ id: 'r', text: 'R' }] } })
    expect(matchingFromActivity(matching)?.key).toBeNull()
    expect(matchingPayload(matching, { l: 'r' })).toEqual({ matches: [{ leftId: 'l', rightId: 'r' }] })
    expect(previewGames(activity({ kind: 'FINAL_TEST' }))).toEqual(['exam'])
  })
})

describe('MatchingBoard', () => {
  it('locks right pairs, shakes wrong ones and scores the first choice', async () => {
    const onFinish = vi.fn()
    const key: Record<string, string> = { a: 'ra', b: 'rb' }
    render(
      <App>
        <MatchingBoard
          title="Nối"
          left={[{ id: 'a', text: 'Trái A' }, { id: 'b', text: 'Trái B' }]}
          right={[{ id: 'rb', text: 'Phải B' }, { id: 'ra', text: 'Phải A' }]}
          check={async (l, r) => key[l] === r}
          onFinish={onFinish}
          onExit={vi.fn()}
        />
      </App>,
    )
    fireEvent.click(screen.getByRole('button', { name: /Trái A/ }))
    fireEvent.click(screen.getByRole('button', { name: /Phải B/ }))
    await waitFor(() => expect(screen.getByRole('button', { name: /Phải B/ })).toHaveClass('is-wrong'))
    expect(screen.getByText('Chưa đúng, thử ô khác nhé!')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Trái A/ }))
    fireEvent.click(screen.getByRole('button', { name: /Phải A/ }))
    await waitFor(() => expect(screen.getByRole('button', { name: /Trái A/ })).toBeDisabled())

    fireEvent.click(screen.getByRole('button', { name: /Phải B/ }))
    fireEvent.click(screen.getByRole('button', { name: /Trái B/ }))
    expect(await screen.findByText('Đã nối xong!')).toBeInTheDocument()
    expect(onFinish).toHaveBeenCalledWith({ a: 'rb', b: 'rb' }, 1)
  })
})

describe('redoing a finished task', () => {
  it('opens a finished test as practice and offers another redo from the result', () => {
    const done = activity({
      kind: 'CHECKPOINT', title: 'Kiểm tra chặng', status: 'COMPLETED', passThresholdPercent: 80, maxAttempts: 2, attemptCount: 2,
      content: { questions: [mcq(1)] },
    })
    const { unmount } = render(
      <App>
        <ExamPlayer activity={done} onSubmit={vi.fn()} onExit={vi.fn()} />
      </App>,
    )
    expect(screen.getByText(/Làm lại để luyện tập/)).toBeInTheDocument()
    expect(screen.getByText('Luyện tập')).toBeInTheDocument()
    unmount()

    const onRetry = vi.fn()
    render(
      <App>
        <ExamResult
          activity={done}
          answers={null}
          onRetry={onRetry}
          onClose={vi.fn()}
          result={{
            activityId: done.activityId, scorePercent: 0, passed: false, status: 'COMPLETED', attemptCount: 2, attemptsLeft: 0,
            items: [{ itemId: 'q1', correct: false, earned: 0 }], nextActivityId: null, pathStatus: 'COMPLETED',
            revealedContent: { questions: [mcq(1)] }, planChanges: [], isPractice: true,
          }}
        />
      </App>,
    )
    expect(screen.getByText('Kết quả luyện tập')).toBeInTheDocument()
    expect(screen.queryByText(/hoàn thành cả lộ trình/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Làm lại' }))
    expect(onRetry).toHaveBeenCalled()
  })
})

describe('ExamPlayer', () => {
  it('answers with big cards, jumps from the grid and confirms before handing in unanswered questions', async () => {
    const onSubmit = vi.fn()
    const test = activity({ kind: 'CHECKPOINT', title: 'Kiểm tra chặng', passThresholdPercent: 80, maxAttempts: 2, content: { questions: [mcq(1), mcq(2)] } })
    render(
      <App>
        <ExamPlayer activity={test} onSubmit={onSubmit} onExit={vi.fn()} />
      </App>,
    )
    expect(screen.getByText('Câu 1')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: /Đáp án 1/ }))
    expect(screen.getByRole('radio', { name: /Đáp án 1/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText('1/2')).toBeInTheDocument()

    const grid = screen.getByRole('region', { name: 'Kiểm tra chặng' })
    fireEvent.click(within(grid).getByRole('button', { name: 'Câu 2' }))
    expect(screen.getByText('Câu hỏi 2')).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: 'Nộp bài' })[0])
    expect((await screen.findAllByText('Còn 1 câu chưa trả lời')).length).toBeGreaterThan(0)
    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: 'Nộp bài' }).at(-1)!)
    })
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0][0].answers).toEqual([
      { questionId: 'q1', selectedOptionIds: ['q1-a'] },
      { questionId: 'q2', selectedOptionIds: [] },
    ])
  })

  it('tells the student when a task has no questions instead of letting it pass', () => {
    render(
      <App>
        <ExamPlayer activity={activity({ kind: 'PRE_TEST', content: {} })} onExit={vi.fn()} />
      </App>,
    )
    expect(screen.getByText('Nhiệm vụ này chưa có câu hỏi')).toBeInTheDocument()
  })
})

describe('student path list', () => {
  it('puts running paths first (nearest deadline) and finished ones after', () => {
    const paths = [
      summary({ learningPathId: 'done', status: 'COMPLETED', endDate: '2026-11-01' }),
      summary({ learningPathId: 'late', status: 'PUBLISHED', endDate: '2026-12-20' }),
      summary({ learningPathId: 'soon', status: 'PUBLISHED', endDate: '2026-11-25' }),
    ]
    const { running, finished } = groupStudentPaths(paths)
    expect(running.map((p) => p.learningPathId)).toEqual(['soon', 'late'])
    expect(finished.map((p) => p.learningPathId)).toEqual(['done'])
  })
})
