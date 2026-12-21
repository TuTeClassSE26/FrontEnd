import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App } from 'antd'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TeacherActivityItems } from '@/features/learning-path/components/teacher/TeacherActivityItems'
import {
  emptyItem,
  itemError,
  itemFromKnowledgeCard,
  itemsFromActivity,
  toFlashcardPayload,
  toPairPayload,
} from '@/features/learning-path/utils/activityItems'
import { learningPathApi } from '@/features/learning-path/api/learningPath.api'
import type { KnowledgeCard, KnowledgeCardLesson } from '@/features/learning-path/types/learningPathApi.types'
import { activity, detail, stage } from './fixtures'

vi.mock('@/shared/components/question-content/rich-editor/AssignmentRichTextEditor', () => ({
  AssignmentRichTextEditor: ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
    <textarea aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}))

vi.mock('@/shared/components/question-content/AssignmentRichContent', () => ({
  AssignmentRichContent: ({ content }: { content: string }) => <span>{content}</span>,
}))

const card = (overrides: Partial<KnowledgeCard> = {}): KnowledgeCard => ({
  cardId: 'kc-1',
  knowledgeNodeId: 'node-1',
  term: 'Biệt thức',
  definition: 'Δ = b² − 4ac',
  matchText: null,
  blankKeyword: 'b² − 4ac',
  example: null,
  commonMistake: null,
  hint: null,
  source: 'TEACHER',
  isApproved: true,
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: null,
  ...overrides,
})

const flashcards = activity({
  activityId: 'flash-1',
  kind: 'FLASHCARD',
  title: 'Thẻ ghi nhớ buổi 8',
  requestedItemCount: 5,
  missingItemCount: 2,
  content: {
    cards: [
      { id: 'c1', knowledgeNodeId: 'node-1', front: 'Nghiệm kép', back: 'Δ = 0', keyword: null, sourceCardId: null },
      { id: 'c2', knowledgeNodeId: 'node-1', front: 'Vô nghiệm', back: 'Δ < 0', keyword: null, sourceCardId: 'kc-9' },
      { id: 'c3', knowledgeNodeId: 'node-1', front: 'Hai nghiệm', back: 'Δ > 0', keyword: null, sourceCardId: null },
    ],
  },
})

describe('editor items', () => {
  it('reads cards and pairs of an activity and builds the payload without ids', () => {
    expect(itemsFromActivity(flashcards).map((i) => [i.left, i.right, i.sourceCardId])).toEqual([
      ['Nghiệm kép', 'Δ = 0', null],
      ['Vô nghiệm', 'Δ < 0', 'kc-9'],
      ['Hai nghiệm', 'Δ > 0', null],
    ])

    const matching = activity({
      kind: 'MATCHING',
      content: { pairs: [{ leftId: 'l', rightId: 'r', left: ' Δ ', right: 'b² − 4ac', knowledgeNodeId: 'node-1', sourceCardId: 'kc-1' }] },
    })
    expect(toPairPayload(itemsFromActivity(matching))).toEqual([
      { knowledgeNodeId: 'node-1', left: 'Δ', right: 'b² − 4ac', sourceCardId: 'kc-1' },
    ])
    expect(toFlashcardPayload([{ ...emptyItem('node-1'), left: ' A ', right: 'B', keyword: ' ' }])[0]).toMatchObject({
      front: 'A',
      back: 'B',
      keyword: null,
      example: null,
    })
  })

  it('turns a knowledge card into a flashcard (definition) or a pair (short text, else definition)', () => {
    expect(itemFromKnowledgeCard('FLASHCARD', card())).toMatchObject({
      left: 'Biệt thức',
      right: 'Δ = b² − 4ac',
      keyword: 'b² − 4ac',
      sourceCardId: 'kc-1',
    })
    expect(itemFromKnowledgeCard('MATCHING', card({ matchText: 'b² − 4ac' })).right).toBe('b² − 4ac')
    expect(itemFromKnowledgeCard('MATCHING', card()).right).toBe('Δ = b² − 4ac')
  })

  it('mirrors the API checks: empty sides, keyword inside the back, distinct right sides', () => {
    const item = { ...emptyItem(), left: 'A', right: 'Δ = 0' }
    expect(itemError('FLASHCARD', { ...item, left: ' ' }, [])).toBe('Nhập mặt trước.')
    expect(itemError('FLASHCARD', { ...item, right: '' }, [])).toBe('Nhập mặt sau.')
    expect(itemError('FLASHCARD', { ...item, keyword: 'xyz' }, [])).toMatch(/Từ khoá/)
    expect(itemError('FLASHCARD', { ...item, keyword: 'Δ = 0' }, [])).toMatch(/Từ khoá/)
    expect(itemError('FLASHCARD', { ...item, keyword: 'Δ' }, [])).toBeNull()
    expect(itemError('MATCHING', item, [{ ...emptyItem(), left: 'B', right: 'δ = 0' }])).toMatch(/trùng/)
    expect(itemError('MATCHING', item, [{ ...emptyItem(), left: 'B', right: 'khác' }])).toBeNull()
  })
})

describe('TeacherActivityItems', () => {
  const lesson: KnowledgeCardLesson = {
    lessonNodeId: 'lesson-a',
    lessonName: 'Bài A',
    chapterName: null,
    knowledge: [
      {
        knowledgeNodeId: 'node-1',
        name: 'Biệt thức',
        requirement: null,
        cards: [card(), card({ cardId: 'kc-9', term: 'Đã dùng' }), card({ cardId: 'kc-draft', term: 'Nháp', isApproved: false })],
      },
    ],
  }

  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(learningPathApi, 'getKnowledgeCards').mockResolvedValue(lesson)
  })

  function renderEditor(target = flashcards, onClose = vi.fn()) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <App>
          <TeacherActivityItems pathId="path-1" activity={target} lessonNodeId="lesson-a" onClose={onClose} />
        </App>
      </QueryClientProvider>,
    )
    return onClose
  }

  it('keeps the cards it has: saving 3 of 5 sends exactly those 3', async () => {
    const save = vi.spyOn(learningPathApi, 'setFlashcards').mockResolvedValue(detail({ stages: [stage()] }))
    renderEditor()

    expect(screen.getByText('Thiếu 2')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Lưu và giữ 3 thẻ'))

    await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
    expect(save.mock.calls[0][0]).toBe('flash-1')
    expect(save.mock.calls[0][1].map((c) => c.front)).toEqual(['Nghiệm kép', 'Vô nghiệm', 'Hai nghiệm'])
    expect(save.mock.calls[0][1][1].sourceCardId).toBe('kc-9')
  })

  it('drops a card locally and sends the rest only on Lưu', async () => {
    const save = vi.spyOn(learningPathApi, 'setFlashcards').mockResolvedValue(detail({ stages: [stage()] }))
    renderEditor()

    fireEvent.click(screen.getByRole('button', { name: 'Bỏ thẻ 2' }))
    expect(save).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Lưu và giữ 2 thẻ'))

    await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
    const [activityId, cards] = save.mock.calls[0]
    expect(activityId).toBe('flash-1')
    expect(cards.map((c) => c.front)).toEqual(['Nghiệm kép', 'Hai nghiệm'])
  })

  it('edits and adds in place, with no extra dialog, and checks the item before accepting it', async () => {
    const save = vi.spyOn(learningPathApi, 'setFlashcards').mockResolvedValue(detail({ stages: [stage()] }))
    renderEditor()

    fireEvent.click(screen.getByRole('button', { name: 'Sửa thẻ 1' }))
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    fireEvent.change(screen.getByLabelText('Mặt trước'), { target: { value: 'Nghiệm kép (sửa)' } })
    fireEvent.click(screen.getByRole('button', { name: 'Xong' }))
    expect(screen.getByText('Nghiệm kép (sửa)')).toBeInTheDocument()

    // A new card starts empty: "Xong" is refused until both sides are filled; "Huỷ" drops it.
    fireEvent.click(screen.getByRole('button', { name: /Thêm thẻ/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Xong' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Nhập mặt trước.')
    expect(screen.getByText('Lưu và giữ 4 thẻ').closest('button')).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }))
    expect(screen.getByText('Lưu và giữ 3 thẻ').closest('button')).toBeEnabled()

    fireEvent.click(screen.getByText('Lưu và giữ 3 thẻ'))
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
    expect(save.mock.calls[0][1].map((c) => c.front)).toEqual(['Nghiệm kép (sửa)', 'Vô nghiệm', 'Hai nghiệm'])
  })

  it('adds approved, unused cards from the Kho thẻ', async () => {
    const save = vi.spyOn(learningPathApi, 'setFlashcards').mockResolvedValue(detail({ stages: [stage()] }))
    renderEditor()

    fireEvent.click(await screen.findByText(/Thêm từ Kho thẻ \(1\)/))
    expect(screen.queryByText('Đã dùng')).not.toBeInTheDocument()
    expect(screen.queryByText('Nháp')).not.toBeInTheDocument()
    fireEvent.click(await screen.findByLabelText(/Biệt thức/, { selector: 'input' }))
    fireEvent.click(screen.getByRole('button', { name: /Thêm 1 thẻ đã chọn/ }))

    fireEvent.click(await screen.findByText('Lưu và giữ 4 thẻ'))
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
    expect(save.mock.calls[0][1].at(-1)).toMatchObject({ front: 'Biệt thức', back: 'Δ = b² − 4ac', keyword: 'b² − 4ac', sourceCardId: 'kc-1' })
  })

  it('saves matching pairs through the matching endpoint', async () => {
    const savePairs = vi.spyOn(learningPathApi, 'setMatching').mockResolvedValue(detail({ stages: [stage()] }))
    renderEditor(
      activity({
        activityId: 'match-1',
        kind: 'MATCHING',
        requestedItemCount: 3,
        missingItemCount: 1,
        content: {
          pairs: [
            { leftId: 'l1', rightId: 'r1', left: 'Δ > 0', right: 'Hai nghiệm' },
            { leftId: 'l2', rightId: 'r2', left: 'Δ = 0', right: 'Nghiệm kép' },
          ],
        },
      }),
    )

    fireEvent.click(await screen.findByText('Lưu và giữ 2 cặp'))
    await waitFor(() => expect(savePairs).toHaveBeenCalledTimes(1))
    expect(savePairs.mock.calls[0][0]).toBe('match-1')
    expect(savePairs.mock.calls[0][1].map((p) => p.right)).toEqual(['Hai nghiệm', 'Nghiệm kép'])
  })
})
