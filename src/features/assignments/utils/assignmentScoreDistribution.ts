export const ASSIGNMENT_TOTAL_SCORE_TICKS = 100
export const ASSIGNMENT_SCORE_TICK = 0.1
export const ASSIGNMENT_MAX_SCORED_QUESTIONS = 100

export interface AssignmentScoreItem {
  questionId: string
  orderIndex: number
  score: number
}

const toTicks = (score: number) => Math.round(score * 10)
const toScore = (ticks: number) => ticks / 10

export function isAssignmentScoreDistributionValid(items: AssignmentScoreItem[]) {
  if (!items.length || items.length > ASSIGNMENT_MAX_SCORED_QUESTIONS) return false
  const ticks = items.map((item) => toTicks(item.score))
  return ticks.every((score) => score >= 1) && ticks.reduce((sum, score) => sum + score, 0) === ASSIGNMENT_TOTAL_SCORE_TICKS
}

export function assignmentScoreBounds(questionCount: number) {
  if (questionCount < 1 || questionCount > ASSIGNMENT_MAX_SCORED_QUESTIONS) return null
  return { min: ASSIGNMENT_SCORE_TICK, max: toScore(ASSIGNMENT_TOTAL_SCORE_TICKS - (questionCount - 1)) }
}

export function normalizeAssignmentScores(items: AssignmentScoreItem[]): AssignmentScoreItem[] | null {
  const bounds = assignmentScoreBounds(items.length)
  if (!bounds) return null
  if (items.length === 1) return [{ ...items[0], score: 10 }]

  const distributableTicks = ASSIGNMENT_TOTAL_SCORE_TICKS - items.length
  const weights = items.map((item) => Math.max(0, toTicks(item.score) - 1))
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0)
  const quotas = items.map((item, index) => ({
    item,
    index,
    quota: weightTotal > 0
      ? distributableTicks * weights[index] / weightTotal
      : distributableTicks / items.length,
  }))
  const allocated = quotas.map((item) => Math.floor(item.quota))
  let residual = distributableTicks - allocated.reduce((sum, value) => sum + value, 0)
  const remainderOrder = [...quotas].sort((left, right) =>
    (right.quota - Math.floor(right.quota)) - (left.quota - Math.floor(left.quota))
    || left.item.orderIndex - right.item.orderIndex)

  for (const item of remainderOrder) {
    if (residual <= 0) break
    allocated[item.index] += 1
    residual -= 1
  }

  return items.map((item, index) => ({ ...item, score: toScore(allocated[index] + 1) }))
}

export function redistributeAssignmentScores(items: AssignmentScoreItem[], questionId: string, requestedScore: number): AssignmentScoreItem[] | null {
  const bounds = assignmentScoreBounds(items.length)
  const selected = items.find((item) => item.questionId === questionId)
  if (!bounds || !selected || !Number.isFinite(requestedScore)) return null

  if (items.length === 1) return [{ ...selected, score: 10 }]

  const requestedTicks = Math.min(toTicks(bounds.max), Math.max(1, toTicks(requestedScore)))
  const others = items.filter((item) => item.questionId !== questionId)
  const remainingTicks = ASSIGNMENT_TOTAL_SCORE_TICKS - requestedTicks
  const distributableTicks = remainingTicks - others.length
  if (distributableTicks < 0) return null

  const weights = others.map((item) => Math.max(0, toTicks(item.score) - 1))
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0)
  const quotas = others.map((item, index) => ({
    item,
    index,
    quota: weightTotal > 0 ? distributableTicks * weights[index] / weightTotal : distributableTicks / others.length,
  }))
  const allocated = quotas.map((item) => Math.floor(item.quota))
  let residual = distributableTicks - allocated.reduce((sum, value) => sum + value, 0)
  const remainderOrder = [...quotas].sort((left, right) => (right.quota - Math.floor(right.quota)) - (left.quota - Math.floor(left.quota))
    || left.item.orderIndex - right.item.orderIndex)
  for (const item of remainderOrder) {
    if (residual <= 0) break
    allocated[item.index] += 1
    residual -= 1
  }

  const redistributed = new Map<string, number>([[questionId, requestedTicks]])
  others.forEach((item, index) => redistributed.set(item.questionId, allocated[index] + 1))
  return items.map((item) => ({ ...item, score: toScore(redistributed.get(item.questionId) ?? toTicks(item.score)) }))
}
