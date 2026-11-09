import type { Lesson } from '../types/learningPath.types'

/** Chapters already carry their own "Chương n" prefix; lessons are numbered in curriculum order, topics are not. */
export const lessonLabel = (lessons: Lesson[], lesson: Lesson) =>
  `Bài ${lessons.findIndex(item => item.id === lesson.id) + 1} · ${lesson.title}`
