import { describe, expect, it } from 'vitest'
import { initial } from '@/features/learning-path/data/learningPathSampleData'
import { removeSession, canRemoveSession } from '@/features/learning-path/utils/removeSession'
import { sessionSlots } from '@/features/learning-path/utils/planMetrics'

const WEEK = 2

describe('removeSession', () => {
  it('moves the tasks of the deleted session to the remaining sessions of the same week', () => {
    const before = sessionSlots(initial, WEEK)
    const target = before[0]
    const taskIds = target.tasks.map(task => task.id)
    expect(taskIds.length).toBeGreaterThan(0)

    const result = removeSession(initial, target.lesson.id, target.sessionIndex)
    const after = sessionSlots(result.draft, WEEK)

    expect(after).toHaveLength(before.length - 1)
    expect(result.moved).toBe(taskIds.length)
    const remaining = after.flatMap(slot => slot.tasks.map(task => task.id))
    taskIds.forEach(id => expect(remaining).toContain(id))
    expect(after.map(slot => slot.number)).toEqual(after.map((_, index) => index + 1))
  })

  it('keeps tasks of other weeks untouched and refuses to delete the last session of a week', () => {
    const week3 = sessionSlots(initial, 3)
    const result = removeSession(initial, week3[0].lesson.id, week3[0].sessionIndex)
    const week1Before = sessionSlots(initial, 1).flatMap(slot => slot.tasks.map(task => task.id))
    expect(sessionSlots(result.draft, 1).flatMap(slot => slot.tasks.map(task => task.id))).toEqual(week1Before)

    const single = { ...result.draft, lessons: result.draft.lessons.map(item => ({ ...item, selected: item.week === 3 })) }
    expect(sessionSlots(single, 3)).toHaveLength(1)
    expect(canRemoveSession(single, 3)).toBe(false)
  })
})
