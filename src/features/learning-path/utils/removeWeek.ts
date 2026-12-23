import type { Draft } from '../types/learningPath.types'

export type RemoveWeekResult = {
  draft: Draft
  /** Selected lessons of the deleted week that were handed to a neighbouring week. */
  moved: number
  /** Week (after renumbering) that received those lessons. */
  target: number
}

/** A plan needs at least one week. */
export const canRemoveWeek = (draft: Draft) => draft.weeks > 1

/**
 * Deletes a week and renumbers the later ones. Lessons of the deleted week are not lost: they move to the previous
 * week (or to the next one when the first week is deleted), where step 3 flags any extra sessions with a warning.
 */
export function removeWeek(draft: Draft, week: number): RemoveWeekResult {
  if (!canRemoveWeek(draft) || week < 1 || week > draft.weeks) return { draft, moved: 0, target: week }
  const weeks = draft.weeks - 1
  // Renumbered position of the week that takes over: the previous one keeps its number, the next one becomes `week`.
  const target = week > 1 ? week - 1 : 1
  let moved = 0
  const lessons = draft.lessons.map(lesson => {
    if (lesson.week === week) {
      if (lesson.selected) moved += 1
      return { ...lesson, week: target }
    }
    return lesson.week > week ? { ...lesson, week: lesson.week - 1 } : lesson
  })
  return { draft: { ...draft, weeks, lessons }, moved, target }
}
