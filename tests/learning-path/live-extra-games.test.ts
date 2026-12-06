import { describe, expect, it } from 'vitest'
import {
  assignLiveGames,
  bingoCheckPayload,
  bingoCorrectKey,
  bingoLayout,
  bingoSubmitPayload,
  liveGamesFor,
  toBingo,
  toFillBlankExercise,
} from '@/features/learning-path/utils/liveExtraGames'
import { getBingoLines, getCompletedLines } from '@/features/learning-path/utils/studentBingo.utils'
import { initialStudentLearningPathState } from '@/features/learning-path/data/studentLearningPathData'
import type { QuizQuestionView } from '@/features/learning-path/types/learningPathApi.types'
import { activity, detail, stage } from './fixtures'

const mcq = (id: string, n = 4): QuizQuestionView => ({
  id,
  type: 'MCQ',
  level: 'Recognize',
  content: `Câu ${id}`,
  hints: [],
  options: Array.from({ length: n }, (_, i) => ({ id: `${id}-o${i}`, content: `PA ${i}` })),
})
const tf = (id: string): QuizQuestionView => ({
  id,
  type: 'TRUE_FALSE',
  level: 'Understand',
  content: `Đề ${id}`,
  hints: [],
  options: ['a', 'b'].map((s) => ({ id: `${id}-${s}`, content: `Mệnh đề ${s}` })),
})
const quiz = (questions: QuizQuestionView[]) => activity({ activityId: 'quiz', kind: 'QUIZ', status: 'AVAILABLE', content: { questions } })

describe('liveGamesFor', () => {
  it('offers the games that fit each activity kind', () => {
    expect(liveGamesFor(quiz([mcq('q1'), mcq('q2'), mcq('q3')]))).toEqual(['quiz', 'bingo'])
    expect(liveGamesFor(quiz([mcq('q1')]))).toEqual(['quiz'])
    expect(liveGamesFor(quiz([mcq('q1'), tf('t1')]))).toEqual(['bingo'])
    // Đúng / Sai is not a game any more: a quiz of one TRUE_FALSE question opens in the exam player.
    expect(liveGamesFor(quiz([tf('t1')]))).toEqual([])
    expect(liveGamesFor(quiz([]))).toEqual([])
    expect(liveGamesFor(activity({ kind: 'FLASHCARD', content: { cards: [{ id: 'c', knowledgeNodeId: null, front: 'f', back: 'b' }] } }))).toEqual(['flashcard', 'fill-blank'])
    expect(liveGamesFor(activity({ kind: 'MATCHING' }))).toEqual(['matching'])
    expect(liveGamesFor(activity({ kind: 'CHECKPOINT' }))).toEqual([])
  })
})

describe('assignLiveGames', () => {
  const card = { id: 'c', knowledgeNodeId: null, front: 'f', back: 'b' }
  const flash = (id: string, orderIndex: number) => activity({ activityId: id, orderIndex, kind: 'FLASHCARD', content: { cards: [card] } })
  const practice = (id: string, orderIndex: number) =>
    activity({ activityId: id, orderIndex, kind: 'QUIZ', content: { questions: [mcq(`${id}1`), mcq(`${id}2`), mcq(`${id}3`)], left: [{ id: 'l1', text: 'a' }, { id: 'l2', text: 'b' }] } })

  it('gives every task one game, spread over the whole path and never the same twice in a row when it can help', () => {
    const path = detail([
      stage({ stageId: 's1', orderIndex: 1, activities: [flash('f1', 1), practice('p1', 2), practice('p2', 3)] }),
      stage({ stageId: 's2', orderIndex: 2, activities: [flash('f2', 1), practice('p3', 2), practice('p4', 3), activity({ activityId: 'cp', orderIndex: 4, kind: 'CHECKPOINT' })] }),
    ])
    const games = assignLiveGames(path)
    expect([...games.entries()]).toEqual([
      ['f1', 'flashcard'],
      ['p1', 'matching'],
      ['p2', 'quiz'],
      ['f2', 'fill-blank'],
      ['p3', 'bingo'],
      ['p4', 'matching'],
    ])
    // Tests have no game: they open in the exam player.
    expect(games.has('cp')).toBe(false)
  })

  it('keeps a task whose only game is the previous one on that game', () => {
    const matching = (id: string, orderIndex: number) => activity({ activityId: id, orderIndex, kind: 'MATCHING' })
    const games = assignLiveGames(detail([stage({ activities: [matching('m1', 1), matching('m2', 2)] })]))
    expect([...games.values()]).toEqual(['matching', 'matching'])
    expect(assignLiveGames(undefined).size).toBe(0)
  })
})

describe('bingo on a quiz', () => {
  it('never gives a line away with free cells', () => {
    for (let count = 3; count <= 24; count += 1) {
      const { size, free, extraFree } = bingoLayout(count)
      const lines = getBingoLines(size)
      // With nothing answered, no line may be complete.
      expect(getCompletedLines(lines, {}, free, extraFree)).toEqual([])
      expect(size * size - extraFree.length - (free >= 0 ? 1 : 0)).toBe(count)
    }
  })

  it('makes one cell per MCQ and per TRUE_FALSE statement, and builds the check / submit payloads', () => {
    const act = quiz([mcq('q1'), tf('t1')])
    const board = toBingo(act, 'Bài A')!
    const cells = Object.entries(board.cells)
    expect(cells).toHaveLength(3)
    expect(board.exercise.questions.map((q) => q.options.length)).toEqual([4, 2, 2])

    const [mcqCell, stmtA, stmtB] = cells.map(([index, cell]) => [Number(index), cell] as const)
    expect(bingoCheckPayload(mcqCell[1], 'C')).toEqual({ answers: [{ questionId: 'q1', selectedOptionIds: ['q1-o2'] }] })
    expect(bingoCheckPayload(stmtA[1], 'B')).toEqual({ answers: [{ questionId: 't1', statements: { 't1-a': false } }] })
    expect(bingoCorrectKey(mcqCell[1], { itemId: 'q1', correct: false, correctOptionIds: ['q1-o3'], correctStatements: null, correctRightId: null, explanation: null })).toBe('D')
    expect(bingoCorrectKey(stmtB[1], { itemId: 't1', correct: false, correctOptionIds: [], correctStatements: { 't1-b': false }, correctRightId: null, explanation: null })).toBe('B')

    const payload = bingoSubmitPayload(act, board, {
      [mcqCell[0]]: { selectedKey: 'A' },
      [stmtA[0]]: { selectedKey: 'A' },
      [stmtB[0]]: { selectedKey: 'B' },
    })
    expect(payload).toEqual({
      answers: [
        { questionId: 'q1', selectedOptionIds: ['q1-o0'] },
        { questionId: 't1', statements: { 't1-a': true, 't1-b': false } },
      ],
    })
  })

  it('is not offered for options it cannot show or more than 24 cells', () => {
    expect(toBingo(quiz([mcq('q1', 5)]), 'x')).toBeNull()
    expect(toBingo(quiz(Array.from({ length: 25 }, (_, i) => mcq(`q${i}`))), 'x')).toBeNull()
  })
})

describe('Điền ô trống on flashcards', () => {
  it('puts each definition in a blank next to its concept, with every definition in the word bank', () => {
    const act = activity({
      kind: 'FLASHCARD',
      content: {
        cards: [
          { id: 'c1', knowledgeNodeId: null, front: 'Phương trình tích', back: 'A(x)·B(x) = 0 ⇔ A(x) = 0 hoặc B(x) = 0' },
          { id: 'c2', knowledgeNodeId: null, front: 'ĐKXĐ', back: 'Mẫu khác 0' },
        ],
      },
    })
    const game = toFillBlankExercise(act, 'Bài A', initialStudentLearningPathState.fillBlankExercise)
    expect(game.rows.map((r) => r.promptPrefix)).toEqual(['Phương trình tích', 'ĐKXĐ'])
    expect(game.rows[0].segments[0]).toMatchObject({ type: 'blank', id: 'c1', width: 'lg' })
    expect(game.rows[1].segments[0]).toMatchObject({ type: 'blank', id: 'c2', width: 'md' })
    expect([...game.wordBank].sort()).toEqual(['A(x)·B(x) = 0 ⇔ A(x) = 0 hoặc B(x) = 0', 'Mẫu khác 0'].sort())
  })
})
