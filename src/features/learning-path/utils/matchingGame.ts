import type { LearningActivity, MatchingSideItem, SubmitActivityPayload } from '../types/learningPathApi.types'

export interface MatchingData {
  left: MatchingSideItem[]
  right: MatchingSideItem[]
  /** leftId → rightId; only known on the teacher side (full content). */
  key: Record<string, string> | null
}

/** Stable shuffle so the right column is not in the same order as the left one. */
function shuffle<T extends { id: string }>(items: T[]): T[] {
  const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)
  return [...items].sort((a, b) => hash(a.id) - hash(b.id))
}

/**
 * The "Nối câu" board of an activity:
 * - student view: the API already sends `left` / `right` (MATCHING, and practice QUIZ made of single-answer MCQs);
 * - teacher view (full content): built from the pairs, or from each MCQ's stem and its correct option.
 * Returns null when the activity cannot be played as a matching game.
 */
export function matchingFromActivity(activity: LearningActivity): MatchingData | null {
  const { left, right, pairs, questions } = activity.content
  if (left?.length && right?.length) return { left, right, key: null }

  if (activity.kind === 'MATCHING' && pairs && pairs.length >= 2)
    return {
      left: pairs.map((p) => ({ id: p.leftId, text: p.left })),
      right: shuffle(pairs.map((p) => ({ id: p.rightId, text: p.right }))),
      key: Object.fromEntries(pairs.map((p) => [p.leftId, p.rightId])),
    }

  if (activity.kind === 'QUIZ' && questions && questions.length >= 2) {
    const answers = questions.map((q) => (q.type === 'MCQ' ? q.options.filter((o) => o.isCorrect) : []))
    if (answers.some((a) => a.length !== 1)) return null
    const texts = answers.map((a) => a[0].content.trim().toLowerCase())
    if (new Set(texts).size !== texts.length) return null
    return {
      left: questions.map((q) => ({ id: q.id, text: q.content })),
      right: shuffle(answers.map((a) => ({ id: a[0].id, text: a[0].content }))),
      key: Object.fromEntries(questions.map((q, i) => [q.id, answers[i][0].id])),
    }
  }
  return null
}

/** MATCHING sends pairs; a QUIZ played as matching sends each pair as the answer to that question. */
export function matchingPayload(activity: LearningActivity, pairs: Record<string, string>): SubmitActivityPayload {
  const entries = Object.entries(pairs)
  return activity.kind === 'QUIZ'
    ? { answers: entries.map(([questionId, optionId]) => ({ questionId, selectedOptionIds: [optionId] })) }
    : { matches: entries.map(([leftId, rightId]) => ({ leftId, rightId })) }
}
