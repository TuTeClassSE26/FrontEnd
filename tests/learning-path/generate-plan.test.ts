import { describe, expect, it } from 'vitest'
import { initial } from '@/features/learning-path/data/learningPathSampleData'
import { generatePlan } from '@/features/learning-path/utils/generatePlan'
import { overloadedSessions, sessionSlots, topicCoverage } from '@/features/learning-path/utils/planMetrics'

const sessionsOfWeek = (draft: typeof initial, week: number) =>
  draft.lessons.filter(lesson => lesson.selected && lesson.week === week).reduce((sum, lesson) => sum + lesson.sessions, 0)

describe('generatePlan', () => {
  it('gives every week as many sessions as the study days chosen in step 2', () => {
    const plan = generatePlan({ ...initial, weeks: 3, weekdays: [1, 3, 5], sessionsPerWeek: 3 })
    expect([1, 2, 3].map(week => sessionsOfWeek(plan, week))).toEqual([3, 3, 3])
  })

  it('follows the number of weeks and the length of a session', () => {
    const short = generatePlan({ ...initial, weeks: 4, sessionMinutes: 30 })
    const long = generatePlan({ ...initial, weeks: 4, sessionMinutes: 90 })
    expect(short.lessons.filter(lesson => lesson.selected).map(lesson => lesson.week)).toEqual([1, 2, 3, 4])
    const minutes = (draft: typeof initial) => sessionSlots(draft, 1).reduce((sum, slot) => sum + slot.minutes, 0)
    expect(minutes(long)).toBeGreaterThan(minutes(short))
    expect(sessionSlots(long, 1).every(slot => slot.capacity === 90)).toBe(true)
  })

  it('keeps every session inside its time and covers the chosen topics', () => {
    const plan = generatePlan(initial)
    expect(overloadedSessions(plan)).toHaveLength(0)
    const coverage = topicCoverage(plan)
    expect(coverage.covered).toBe(coverage.total)
  })

  it('only plans the topics that are ticked', () => {
    const lessons = initial.lessons.map((lesson, index) => ({
      ...lesson,
      topics: lesson.topics?.map((topic, topicIndex) => ({ ...topic, selected: index === 0 && topicIndex === 0 })),
    }))
    const plan = generatePlan({ ...initial, lessons })
    const planned = plan.lessons.filter(lesson => lesson.selected)
    expect(planned).toHaveLength(1)
    expect(new Set(planned[0].tasks.map(task => task.topic))).toEqual(new Set([lessons[0].topics?.[0].title]))
  })

  it('leaves the draft alone when nothing is ticked', () => {
    const empty = { ...initial, lessons: initial.lessons.map(lesson => ({ ...lesson, topics: lesson.topics?.map(topic => ({ ...topic, selected: false })) })) }
    expect(generatePlan(empty)).toBe(empty)
  })
})

describe('session weekday override', () => {
  it('keeps the picked day for a session, lists sessions in calendar order and fills the rest from the free study days', () => {
    const plan = generatePlan({ ...initial, weeks: 3, weekdays: [1, 2, 3], sessionsPerWeek: 3 })
    const first = sessionSlots(plan, 1)[0]
    expect(first.weekday).toBe(1)
    const lesson = plan.lessons.find(item => item.id === first.lesson.id)!
    const moved = {
      ...plan,
      lessons: plan.lessons.map(item =>
        item.id === lesson.id
          ? { ...item, sessionDetails: { ...item.sessionDetails, [first.sessionIndex]: { ...item.sessionDetails![first.sessionIndex], weekday: 6 } } }
          : item,
      ),
    }
    const slots = sessionSlots(moved, 1)
    expect(slots.map(slot => slot.weekday)).toEqual([1, 2, 6])
    expect(slots[2].key).toBe(first.key)
    expect(slots.map(slot => slot.number)).toEqual([1, 2, 3])
  })
})
