import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App } from 'antd'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cardFormError, TeacherKnowledgeCards } from '@/features/learning-path/components/teacher/TeacherKnowledgeCards'
import { cardLessons, publishSummary } from '@/features/learning-path/components/teacher/TeacherLearningPathDetail'
import { canMatch } from '@/features/learning-path/components/teacher/TeacherActivityQuestions'
import { splitAtKeyword, toFillBlankExercise } from '@/features/learning-path/utils/liveExtraGames'
import { initialStudentLearningPathState } from '@/features/learning-path/data/studentLearningPathData'
import { learningPathApi } from '@/features/learning-path/api/learningPath.api'
import type { KnowledgeCardLesson, PublishResult, QuizQuestionView } from '@/features/learning-path/types/learningPathApi.types'
import { activity, detail, stage } from './fixtures'

vi.mock('@/shared/components/question-content/rich-editor/AssignmentRichTextEditor', () => ({
  AssignmentRichTextEditor: ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
    <textarea aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}))

vi.mock('@/shared/components/question-content/AssignmentRichContent', () => ({
  AssignmentRichContent: ({ content }: { content: string }) => <span>{content}</span>,
}))

describe('fill-in-the-blank from a card keyword', () => {
  it('blanks only the keyword, keeps the text around it and falls back to the whole back', () => {
    expect(splitAtKeyword({ id: 'c', knowledgeNodeId: null, front: 'Δ', back: 'Δ = b² − 4ac', keyword: 'B² − 4AC' })).toEqual({
      before: 'Δ = ',
      answer: 'b² − 4ac',
      after: '',
    })
    expect(splitAtKeyword({ id: 'c', knowledgeNodeId: null, front: 'x', back: 'abc', keyword: 'zz' }).answer).toBe('abc')
    expect(splitAtKeyword({ id: 'c', knowledgeNodeId: null, front: 'x', back: 'abc', keyword: 'abc' }).answer).toBe('abc')
    expect(splitAtKeyword({ id: 'c', knowledgeNodeId: null, front: 'x', back: 'abc' }).answer).toBe('abc')

    const act = activity({
      activityId: 'cards',
      kind: 'FLASHCARD',
      content: {
        cards: [
          { id: 'c1', knowledgeNodeId: null, front: 'Biệt thức', back: 'Δ = b² − 4ac với a ≠ 0', keyword: 'b² − 4ac' },
          { id: 'c2', knowledgeNodeId: null, front: 'ĐKXĐ', back: 'Mẫu khác 0' },
        ],
      },
    })
    const game = toFillBlankExercise(act, 'Bài A', initialStudentLearningPathState.fillBlankExercise)
    expect(game.rows[0].promptPrefix).toBe('Biệt thức:')
    expect(game.rows[0].segments).toEqual([
      { type: 'text', value: 'Δ = ' },
      { type: 'blank', id: 'c1', expected: 'b² − 4ac', accepted: [], width: 'md' },
      { type: 'text', value: ' với a ≠ 0' },
    ])
    expect(game.rows[1].promptPrefix).toBe('ĐKXĐ')
    expect(game.rows[1].segments).toEqual([{ type: 'blank', id: 'c2', expected: 'Mẫu khác 0', accepted: [], width: 'md' }])
    expect([...game.wordBank].sort()).toEqual(['Mẫu khác 0', 'b² − 4ac'].sort())
  })
})

describe('card form checks', () => {
  it('mirrors the API rules', () => {
    expect(cardFormError({ term: ' ', definition: 'x' })).toBe('Nhập thuật ngữ.')
    expect(cardFormError({ term: 'a', definition: '' })).toBe('Nhập định nghĩa.')
    expect(cardFormError({ term: 'a', definition: 'Δ = b² − 4ac', blankKeyword: 'xyz' })).toMatch(/nằm trong định nghĩa/)
    expect(cardFormError({ term: 'a', definition: 'abc', blankKeyword: 'ABC' })).toMatch(/ngắn hơn/)
    expect(cardFormError({ term: 'a', definition: 'Δ = b² − 4ac', blankKeyword: '4AC' })).toBeNull()
  })
})

describe('publish helpers', () => {
  it('lists lesson stages once and summarises what publishing filled in', () => {
    const path = detail([
      stage({ stageId: 'pre', strategy: 'PRE_TEST', curriculumNodeId: null, activities: [] }),
      stage({ stageId: 'a', strategy: 'REMEDIATE', curriculumNodeId: 'lesson-a', title: 'Bài A', activities: [] }),
      stage({ stageId: 'a2', strategy: 'CONSOLIDATE', curriculumNodeId: 'lesson-a', title: 'Bài A (2)', activities: [] }),
      stage({ stageId: 'fin', strategy: 'FINAL_TEST', curriculumNodeId: 'lesson-a', activities: [] }),
    ])
    expect(cardLessons(path)).toEqual([{ lessonNodeId: 'lesson-a', name: 'Bài A' }])

    const result = (extra: Partial<PublishResult>): PublishResult => ({
      path,
      cardActivitiesRefreshed: 0,
      questionsFromBank: 0,
      questionsFromAi: 0,
      aiNote: null,
      warnings: [],
      droppedActivities: [],
      ...extra,
    })
    expect(publishSummary(result({}))).toMatch(/đã đủ nội dung/)
    expect(publishSummary(result({ warnings: ['"Luyện" còn thiếu 1/6 câu'] }))).toMatch(/chưa có thêm nội dung/)
    expect(publishSummary(result({ cardActivitiesRefreshed: 2, questionsFromBank: 3, questionsFromAi: 4 }))).toBe(
      'Trước khi giao, hệ thống đã dựng lại 2 nhiệm vụ từ kho thẻ, bổ sung 3 câu từ kho đề, AI sinh thêm 4 câu.',
    )
  })

  it('offers a short matching answer only for single-answer MCQs', () => {
    const q = (type: string, correct: number): QuizQuestionView => ({
      id: 'q',
      type,
      level: 'Recognize',
      content: '?',
      hints: [],
      options: [0, 1, 2].map((i) => ({ id: `o${i}`, content: `${i}`, isCorrect: i < correct })),
    })
    expect(canMatch(q('MCQ', 1))).toBe(true)
    expect(canMatch(q('MCQ', 2))).toBe(false)
    expect(canMatch(q('TRUE_FALSE', 1))).toBe(false)
  })
})

describe('knowledge card drawer', () => {
  const lesson: KnowledgeCardLesson = {
    lessonNodeId: 'lesson-a',
    lessonName: 'Bài A',
    chapterName: null,
    knowledge: [
      {
        knowledgeNodeId: 'k1',
        name: 'Biệt thức',
        requirement: 'Tính được Δ',
        cards: [
          {
            cardId: 'card-1',
            knowledgeNodeId: 'k1',
            term: 'Hệ số a',
            definition: 'Hệ số của x²',
            matchText: null,
            blankKeyword: null,
            example: null,
            commonMistake: null,
            hint: null,
            source: 'AI',
            isApproved: false,
            createdAt: '2026-11-20T00:00:00Z',
            updatedAt: null,
          },
        ],
      },
      { knowledgeNodeId: 'k2', name: 'Nghiệm kép', requirement: null, cards: [] },
    ],
  }

  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(learningPathApi, 'getKnowledgeCards').mockResolvedValue(lesson)
  })

  function renderDrawer(onApply = vi.fn().mockResolvedValue(true)) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <App>
          <TeacherKnowledgeCards open lessons={[{ lessonNodeId: 'lesson-a', name: 'Bài A' }]} onApply={onApply} onClose={() => {}} />
        </App>
      </QueryClientProvider>,
    )
    return onApply
  }

  it('shows cards per knowledge node, approves drafts and creates a card', async () => {
    const approve = vi.spyOn(learningPathApi, 'approveKnowledgeCards').mockResolvedValue(1)
    const create = vi.spyOn(learningPathApi, 'createKnowledgeCard').mockResolvedValue(lesson.knowledge[0].cards[0])
    const onApply = renderDrawer()

    expect(await screen.findByText('Hệ số a')).toBeTruthy()
    expect(screen.getByText('Nháp')).toBeTruthy()
    expect(screen.getByText(/Chưa có thẻ/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Duyệt 1 thẻ chờ duyệt/ }))
    await waitFor(() => expect(approve).toHaveBeenCalledWith(['card-1']))

    const node = screen.getByRole('region', { name: 'Nghiệm kép' })
    fireEvent.click(within(node).getByRole('button', { name: /Thêm thẻ/ }))
    fireEvent.change(await screen.findByLabelText('Mặt trước (thuật ngữ)'), { target: { value: 'Nghiệm kép' } })
    fireEvent.change(screen.getByLabelText('Mặt sau (định nghĩa)'), { target: { value: 'Khi Δ = 0' } })
    fireEvent.change(screen.getByLabelText('Từ khoá để điền (tuỳ chọn)'), { target: { value: 'Δ = 0' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }))
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ knowledgeNodeId: 'k2', term: 'Nghiệm kép', definition: 'Khi Δ = 0', blankKeyword: 'Δ = 0', isApproved: true }),
      ),
    )

    fireEvent.click(screen.getByRole('button', { name: /Áp dụng vào lộ trình/ }))
    await waitFor(() => expect(onApply).toHaveBeenCalled())
  })

  it('refuses a keyword that is not in the definition before calling the API', async () => {
    const create = vi.spyOn(learningPathApi, 'createKnowledgeCard')
    renderDrawer()
    const node = await screen.findByRole('region', { name: 'Nghiệm kép' })
    fireEvent.click(within(node).getByRole('button', { name: /Thêm thẻ/ }))
    fireEvent.change(await screen.findByLabelText('Mặt trước (thuật ngữ)'), { target: { value: 'x' } })
    fireEvent.change(screen.getByLabelText('Mặt sau (định nghĩa)'), { target: { value: 'định nghĩa' } })
    fireEvent.change(screen.getByLabelText('Từ khoá để điền (tuỳ chọn)'), { target: { value: 'không có' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(await screen.findByText(/phải nằm trong định nghĩa/)).toBeTruthy()
    expect(create).not.toHaveBeenCalled()
  })
})
