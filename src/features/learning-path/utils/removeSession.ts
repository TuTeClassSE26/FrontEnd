import type { Draft, Lesson, Task } from '../types/learningPath.types'
import { sessionSlots, taskMinutes, taskSessionIndex } from './planMetrics'

export type RemoveSessionResult = {
  draft: Draft
  /** Tasks of the deleted session that were handed to the remaining sessions of the week. */
  moved: number
  /** True when the lesson had no other session, so it leaves the plan together with the session. */
  lessonDropped: boolean
}

/** A week needs at least one session, so the last one cannot be deleted. */
export const canRemoveSession = (draft: Draft, week: number) => sessionSlots(draft, week).length > 1

/**
 * Deletes one session of a week. Its tasks go to the remaining sessions of the same week, always to the one with the
 * most free minutes, so durations stay balanced. Later sessions of the same lesson are renumbered.
 */
export function removeSession(draft: Draft, lessonId: number, sessionIndex: number): RemoveSessionResult {
  const lesson = draft.lessons.find(item => item.id === lessonId)
  if (!lesson) return { draft, moved: 0, lessonDropped: false }
  const slots = sessionSlots(draft, lesson.week)
  const target = slots.find(slot => slot.lesson.id === lessonId && slot.sessionIndex === sessionIndex)
  const rest = slots.filter(slot => slot !== target)
  if (!target || rest.length === 0) return { draft, moved: 0, lessonDropped: false }

  const load = new Map(rest.map(slot => [slot.key, slot.minutes]))
  const free = (key: string, capacity: number) => capacity - (load.get(key) ?? 0)
  const destination = new Map<number, { lessonId: number; sessionIndex: number }>()
  for (const task of target.tasks) {
    const best = rest.reduce((a, b) => (free(a.key, a.capacity) >= free(b.key, b.capacity) ? a : b))
    load.set(best.key, (load.get(best.key) ?? 0) + taskMinutes(task))
    destination.set(task.id, { lessonId: best.lesson.id, sessionIndex: best.sessionIndex })
  }

  const shift = (id: number, index: number) => (id === lessonId && index > sessionIndex ? index - 1 : index)
  const lessons = draft.lessons.map((item): Lesson => {
    const explicit: Task[] = item.tasks.map((task, index) => ({
      ...task,
      sessionIndex: taskSessionIndex(task, index, item),
    }))
    const kept = explicit
      .filter(task => !destination.has(task.id) && !(item.id === lessonId && task.sessionIndex === sessionIndex))
      .map(task => ({ ...task, sessionIndex: shift(item.id, task.sessionIndex ?? 1) }))
    const incoming = target.tasks
      .filter(task => destination.get(task.id)?.lessonId === item.id)
      .map(task => ({ ...task, sessionIndex: shift(item.id, destination.get(task.id)?.sessionIndex ?? 1) }))
    if (item.id !== lessonId) return incoming.length || kept.length !== item.tasks.length ? { ...item, tasks: [...kept, ...incoming] } : item

    const details = Object.fromEntries(
      Object.entries(item.sessionDetails ?? {})
        .filter(([key]) => Number(key) !== sessionIndex)
        .map(([key, value]) => [shift(item.id, Number(key)), value]),
    )
    const sessions = item.sessions - 1
    return {
      ...item,
      sessions: Math.max(1, sessions),
      selected: sessions > 0 ? item.selected : false,
      sessionDetails: details,
      tasks: [...kept, ...incoming],
    }
  })
  return { draft: { ...draft, lessons }, moved: target.tasks.length, lessonDropped: lesson.sessions <= 1 }
}
