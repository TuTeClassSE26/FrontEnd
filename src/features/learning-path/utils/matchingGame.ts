import type { LearningActivity, MatchingSideItem, SubmitActivityPayload } from '../types/learningPathApi.types'

export interface MatchingData {
  left: MatchingSideItem[]
  right: MatchingSideItem[]
  /** leftId → rightId; only known on the teacher side (full content). */
  key: Record<string, string> | null
  /** The board is played round by round, at most 6 pairs per round. */
  rounds: { left: MatchingSideItem[]; right: MatchingSideItem[] }[]
}

export const MAX_PAIRS_PER_ROUND = 6

/**
 * Round (1-based) of each of `count` pairs, in order: as few rounds as possible with at most 6 pairs each, sizes as
 * even as possible, smaller rounds first (11 → 5 + 6, 7 → 3 + 4, never 6 + 1). Same rule as the API.
 */
export function matchingRounds(count: number): number[] {
  if (count <= 0) return []
  const rounds = Math.ceil(count / MAX_PAIRS_PER_ROUND)
  const size = Math.floor(count / rounds)
  const bigger = count % rounds
  const result: number[] = []
  for (let round = 1; round <= rounds; round++) {
    const take = size + (round > rounds - bigger ? 1 : 0)
    for (let i = 0; i < take; i++) result.push(round)
  }
  return result
}

/**
 * Gives every item a round. API items already carry one; teacher-side items get it from the left order (the right
 * item takes the round of its pair). Older API data without rounds: left by order, right all shown each round.
 */
function withRounds(left: MatchingSideItem[], right: MatchingSideItem[], key: Record<string, string> | null): MatchingData['rounds'] {
  const leftRounds = left.every((l) => l.round) ? left.map((l) => l.round!) : matchingRounds(left.length)
  const roundOfLeft = new Map(left.map((l, i) => [l.id, leftRounds[i]]))
  const roundOfRight = (r: MatchingSideItem): number | undefined => {
    if (r.round) return r.round
    const owner = key ? Object.keys(key).find((l) => key[l] === r.id) : undefined
    return owner ? roundOfLeft.get(owner) : undefined
  }
  const count = Math.max(0, ...leftRounds)
  return Array.from({ length: count }, (_, i) => {
    const round = i + 1
    return {
      left: left.filter((_, j) => leftRounds[j] === round),
      right: right.filter((r) => {
        const own = roundOfRight(r)
        return own === undefined || own === round
      }),
    }
  })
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
  if (left?.length && right?.length) return { left, right, key: null, rounds: withRounds(left, right, null) }

  if (activity.kind === 'MATCHING' && pairs && pairs.length >= 2) {
    const data = {
      left: pairs.map((p) => ({ id: p.leftId, text: p.left })),
      right: shuffle(pairs.map((p) => ({ id: p.rightId, text: p.right }))),
      key: Object.fromEntries(pairs.map((p) => [p.leftId, p.rightId])),
    }
    return { ...data, rounds: withRounds(data.left, data.right, data.key) }
  }

  if (activity.kind === 'QUIZ' && questions && questions.length >= 2) {
    const answers = questions.map((q) => (q.type === 'MCQ' ? q.options.filter((o) => o.isCorrect) : []))
    if (answers.some((a) => a.length !== 1)) return null
    const texts = answers.map((a) => a[0].content.trim().toLowerCase())
    if (new Set(texts).size !== texts.length) return null
    const data = {
      left: questions.map((q) => ({ id: q.id, text: q.content })),
      right: shuffle(answers.map((a) => ({ id: a[0].id, text: a[0].content }))),
      key: Object.fromEntries(questions.map((q, i) => [q.id, answers[i][0].id])),
    }
    return { ...data, rounds: withRounds(data.left, data.right, data.key) }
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
