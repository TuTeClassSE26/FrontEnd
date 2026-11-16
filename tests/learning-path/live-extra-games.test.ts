import { describe, expect, it } from 'vitest'
import {
  bingoCheckPayload,
  bingoCorrectKey,
  bingoLayout,
  bingoSubmitPayload,
  liveGamesFor,
  toBingo,
  toFillBlankExercise,
  toTrueFalse,
  trueFalseKey,
  trueFalsePayload,
} from '@/features/learning-path/utils/liveExtraGames'
import { getBingoLines, getCompletedLines } from '@/features/learning-path/utils/studentBingo.utils'
import { initialStudentLearningPathState } from '@/features/learning-path/data/studentLearningPathData'
import type { QuizQuestionView } from '@/features/learning-path/types/learningPathApi.types'
import { activity } from './fixtures'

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
    expect(liveGamesFor(quiz([mcq('q1'), mcq('q2'), mcq('q3')]))).toEqual(['quiz', 'bingo', 'true-false'])
    expect(liveGamesFor(quiz([mcq('q1')]))).toEqual(['quiz', 'true-false'])
    expect(liveGamesFor(quiz([mcq('q1'), tf('t1')]))).toEqual(['bingo', 'true-false'])
    expect(liveGamesFor(quiz([]))).toEqual([])
    expect(liveGamesFor(activity({ kind: 'FLASHCARD', content: { cards: [{ id: 'c', knowledgeNodeId: null, front: 'f', back: 'b' }] } }))).toEqual(['flashcard', 'fill-blank'])
    expect(liveGamesFor(activity({ kind: 'MATCHING' }))).toEqual(['matching'])
    expect(liveGamesFor(activity({ kind: 'CHECKPOINT' }))).toEqual([])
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

describe('Đúng / Sai on a quiz', () => {
  it('turns MCQ options and TRUE_FALSE statements into rows and grades them from /check', () => {
    const act = quiz([mcq('q1', 2), tf('t1')])
    const game = toTrueFalse(act)
    expect(game.questions).toHaveLength(4)
    const picks = { 'q1:q1-o0': true, 'q1:q1-o1': false, 't1:t1-a': true, 't1:t1-b': true }
    expect(trueFalsePayload(act, game, picks)).toEqual({
      answers: [
        { questionId: 'q1', selectedOptionIds: ['q1-o0'] },
        { questionId: 't1', statements: { 't1-a': true, 't1-b': true } },
      ],
    })
    const key = trueFalseKey(game, [
      { itemId: 'q1', correct: false, correctOptionIds: ['q1-o1'], correctStatements: null, correctRightId: null, explanation: 'Vì vậy' },
      { itemId: 't1', correct: false, correctStatements: { 't1-a': true, 't1-b': false }, correctOptionIds: [], correctRightId: null, explanation: null },
    ])
    expect(Object.fromEntries(Object.entries(key).map(([id, v]) => [id, v.correct]))).toEqual({
      'q1:q1-o0': false,
      'q1:q1-o1': true,
      't1:t1-a': true,
      't1:t1-b': false,
    })
    expect(key['q1:q1-o0'].explanation).toBe('Vì vậy')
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
    expect(game.trueFalseQuestions).toEqual([])
  })
})
