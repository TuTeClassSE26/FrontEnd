import { describe, expect, it } from 'vitest'
import { initial } from '@/features/learning-path/data/learningPathSampleData'
import { generatePlan } from '@/features/learning-path/utils/generatePlan'
import { canRemoveWeek, removeWeek } from '@/features/learning-path/utils/removeWeek'

const plan = generatePlan({ ...initial, weeks: 3 })
const weeksOf = (draft: typeof plan) => draft.lessons.filter(lesson => lesson.selected).map(lesson => lesson.week)

describe('removeWeek', () => {
  it('drops an empty extra week without touching the others', () => {
    const extra = { ...plan, weeks: 4 }
    const result = removeWeek(extra, 4)
    expect(result.draft.weeks).toBe(3)
    expect(result.moved).toBe(0)
    expect(weeksOf(result.draft)).toEqual(weeksOf(plan))
  })

  it('renumbers later weeks and hands the lessons of the deleted week to the previous one', () => {
    const result = removeWeek(plan, 2)
    expect(result.draft.weeks).toBe(2)
    expect(result.target).toBe(1)
    expect(result.moved).toBeGreaterThan(0)
    expect(weeksOf(result.draft).every(week => week >= 1 && week <= 2)).toBe(true)
    // the old week 3 is week 2 now
    const oldWeekThree = plan.lessons.filter(lesson => lesson.selected && lesson.week === 3).map(lesson => lesson.id)
    result.draft.lessons.filter(lesson => oldWeekThree.includes(lesson.id)).forEach(lesson => expect(lesson.week).toBe(2))
  })

  it('moves the first week into what becomes the first week and keeps at least one week', () => {
    const result = removeWeek(plan, 1)
    expect(result.target).toBe(1)
    expect(Math.min(...weeksOf(result.draft))).toBe(1)
    const single = { ...plan, weeks: 1 }
    expect(canRemoveWeek(single)).toBe(false)
    expect(removeWeek(single, 1).draft).toBe(single)
  })
})
