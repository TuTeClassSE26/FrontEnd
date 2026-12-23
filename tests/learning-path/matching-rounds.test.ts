import { describe, expect, it } from 'vitest'
import type { LearningActivity } from '@/features/learning-path/types/learningPathApi.types'
import { matchingFromActivity, matchingRounds } from '@/features/learning-path/utils/matchingGame'
import { toMatchingExercise } from '@/features/learning-path/utils/liveStudentGame'

const sizes = (rounds: number[]) => [...new Set(rounds)].map((r) => rounds.filter((x) => x === r).length)

describe('matchingRounds', () => {
  it.each([
    [2, [2]],
    [6, [6]],
    [7, [3, 4]],
    [11, [5, 6]],
    [12, [6, 6]],
    [13, [4, 4, 5]],
  ])('%i pairs → rounds of %j (max 6, balanced, never 6 + 1)', (count, expected) => {
    expect(sizes(matchingRounds(count))).toEqual(expected)
  })
})

function matchingActivity(count: number): LearningActivity {
  const pairs = Array.from({ length: count }, (_, i) => ({
    leftId: `l${i}`,
    rightId: `r${i}`,
    left: `Thuật ngữ ${i}`,
    right: `Định nghĩa ${i}`,
  }))
  return {
    activityId: 'a1',
    kind: 'MATCHING',
    title: 'Nối',
    status: 'AVAILABLE',
    estimatedMinutes: 10,
    content: { pairs },
  } as unknown as LearningActivity
}

describe('matching board rounds', () => {
  it('teacher preview: each round shows only the answers of its own pairs', () => {
    const data = matchingFromActivity(matchingActivity(7))!
    expect(data.rounds.map((r) => r.left.length)).toEqual([3, 4])
    for (const round of data.rounds) {
      expect(round.right.map((r) => r.id).sort()).toEqual(round.left.map((l) => data.key![l.id]).sort())
    }
  })

  it('student game: one page per API round, right column filtered by round', () => {
    const left = Array.from({ length: 11 }, (_, i) => ({ id: `l${i}`, text: `L${i}`, round: i < 5 ? 1 : 2 }))
    const right = Array.from({ length: 11 }, (_, i) => ({ id: `r${i}`, text: `R${i}`, round: i < 5 ? 1 : 2 }))
    const activity = { ...matchingActivity(0), content: { left, right } } as LearningActivity
    const exercise = toMatchingExercise(activity, 'Bài 1')
    expect(exercise.pages.map((p) => [p.leftItems.length, p.rightItems.length])).toEqual([
      [5, 5],
      [6, 6],
    ])
    expect(exercise.pages[1].leftItems[0].order).toBe(6)
  })
  it('finished task (full content with pairs): the board is still built, not empty', () => {
    const exercise = toMatchingExercise(matchingActivity(7), 'Bài 1')
    expect(exercise.pages.map((p) => [p.leftItems.length, p.rightItems.length])).toEqual([
      [3, 3],
      [4, 4],
    ])
    expect(exercise.totalQuestions).toBe(7)
  })
})
