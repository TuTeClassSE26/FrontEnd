import { EMPTY_MATRIX_COUNTS, type AssignmentMatrixCounts } from './AssignmentMatrixTable'

export interface AllocationRatios {
  recognize: number
  understand: number
  apply: number
  mcq: number
  trueFalse: number
  essay: number
}

export interface LessonAllocationTarget {
  lessonId: string
  knowledgeNodeIds: string[]
}

export interface KnowledgeNodeAllocation {
  knowledgeNodeId: string
  counts: AssignmentMatrixCounts
}

export interface LessonAllocation {
  lessonId: string
  quota: number
  counts: AssignmentMatrixCounts
  nodes: KnowledgeNodeAllocation[]
}

type Slot = {
  type: 'mcq' | 'trueFalse' | 'essay'
  level: 'recognize' | 'understand' | 'apply'
}

export function largestRemainder(total: number, weights: number[]) {
  if (total <= 0 || weights.length === 0) return weights.map(() => 0)
  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0)
  if (weightTotal <= 0) return weights.map(() => 0)
  const exact = weights.map((weight) => (total * weight) / weightTotal)
  const counts = exact.map((value) => Math.floor(value))
  let remaining = total - counts.reduce((sum, count) => sum + count, 0)
  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((left, right) => right.fraction - left.fraction || left.index - right.index)
  for (let index = 0; remaining > 0 && index < order.length; index += 1) {
    counts[order[index].index] += 1
    remaining -= 1
  }
  return counts
}

export function splitAcrossLessons(total: number, lessonCount: number) {
  if (lessonCount <= 0 || total <= 0) return Array.from({ length: Math.max(lessonCount, 0) }, () => 0)
  const base = Math.floor(total / lessonCount)
  const extra = total % lessonCount
  return Array.from({ length: lessonCount }, (_, index) => base + (index < extra ? 1 : 0))
}

export function countsForQuota(quota: number, ratios: AllocationRatios): AssignmentMatrixCounts {
  const [recognize, understand, apply] = largestRemainder(quota, [ratios.recognize, ratios.understand, ratios.apply])
  const [mcq, trueFalse, essay] = largestRemainder(quota, [ratios.mcq, ratios.trueFalse, ratios.essay])
  return { recognize, understand, apply, mcq, trueFalse, essay }
}

function slotsOf(counts: AssignmentMatrixCounts): Slot[] {
  const types: Slot['type'][] = [
    ...Array<Slot['type']>(counts.mcq).fill('mcq'),
    ...Array<Slot['type']>(counts.trueFalse).fill('trueFalse'),
    ...Array<Slot['type']>(counts.essay).fill('essay'),
  ]
  const levels: Slot['level'][] = [
    ...Array<Slot['level']>(counts.recognize).fill('recognize'),
    ...Array<Slot['level']>(counts.understand).fill('understand'),
    ...Array<Slot['level']>(counts.apply).fill('apply'),
  ]
  return types.map((type, index) => ({ type, level: levels[index] }))
}

function countsFromSlots(slots: Slot[]): AssignmentMatrixCounts {
  const counts = { ...EMPTY_MATRIX_COUNTS }
  for (const slot of slots) {
    counts[slot.type] += 1
    counts[slot.level] += 1
  }
  return counts
}

export function spreadLessonCounts(knowledgeNodeIds: string[], counts: AssignmentMatrixCounts): KnowledgeNodeAllocation[] {
  if (knowledgeNodeIds.length === 0) return []
  const buckets = knowledgeNodeIds.map(() => [] as Slot[])
  slotsOf(counts).forEach((slot, index) => {
    buckets[index % buckets.length].push(slot)
  })
  return knowledgeNodeIds.map((knowledgeNodeId, index) => ({
    knowledgeNodeId,
    counts: countsFromSlots(buckets[index]),
  }))
}

export function allocateLessons(
  lessons: LessonAllocationTarget[],
  total: number,
  ratios: AllocationRatios,
): LessonAllocation[] {
  const quotas = splitAcrossLessons(total, lessons.length)
  return lessons.map((lesson, index) => {
    const counts = countsForQuota(quotas[index], ratios)
    return {
      lessonId: lesson.lessonId,
      quota: quotas[index],
      counts,
      nodes: quotas[index] > 0 ? spreadLessonCounts(lesson.knowledgeNodeIds, counts) : [],
    }
  })
}
