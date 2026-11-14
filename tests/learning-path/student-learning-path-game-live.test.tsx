import { describe, expect, it } from 'vitest'
import {
  gameFor,
  mapPosition,
  toMatchingExercise,
  toQuizExercise,
  toStudentState,
} from '@/features/learning-path/utils/liveStudentGame'
import { initialStudentLearningPathState } from '@/features/learning-path/data/studentLearningPathData'
import { activity, detail, stage } from './fixtures'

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

  it('chooses the screen by kind and pages matching items', () => {
    expect(gameFor(quiz)).toBe('quiz')
    expect(gameFor(test)).toBe('exam')
    expect(gameFor(activity({ kind: 'QUIZ', content: { questions: [{ ...quiz.content.questions![0], type: 'TRUE_FALSE' }] } }))).toBe('exam')
    const left = Array.from({ length: 7 }, (_, i) => ({ id: `l${i}`, text: `L${i}` }))
    const matching = toMatchingExercise(activity({ kind: 'MATCHING', content: { left, right: [{ id: 'r', text: 'R' }] } }), 'Bài A')
    expect(matching.pages.map((p) => p.leftItems.length)).toEqual([6, 1])
    expect(matching.pages[0].leftItems.every((i) => i.correctRightId === '')).toBe(true)
    expect(mapPosition(0, 3)).toEqual({ left: '5.5%', top: '66.5%' })
  })
})
