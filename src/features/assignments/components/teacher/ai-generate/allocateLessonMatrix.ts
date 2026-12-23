import { EMPTY_MATRIX_COUNTS, type AssignmentMatrixCounts } from './AssignmentMatrixTable'

export interface AllocationRatios {
  recognize: number
  understand: number
  apply: number
  /** Vận dụng cao; absent = 0 */
  applyHigh?: number
  mcq: number
  trueFalse: number
  essay: number
}

export interface LessonAllocationTarget {
  lessonId: string
  /** Chapter of the lesson; when lessons span several chapters the chapters are weighted by their ticked knowledge. */
  chapterId?: string
  knowledgeNodeIds: string[]
  requirementLevels?: Array<string | null>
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
  level: 'recognize' | 'understand' | 'apply' | 'applyHigh'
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

/**
 * Share of each chapter. Chapters are weighted by the knowledge ticked in them, every chapter keeps at least
 * one question (while the paper has enough), and none takes more than one and a half times an equal share, so a long
 * chapter gets more questions without taking over the paper.
 */
export function splitAcrossChapters(total: number, weights: number[]) {
  const count = weights.length
  if (count === 0 || total <= 0) return weights.map(() => 0)
  if (total <= count) {
    // Not enough questions for every chapter: the heaviest chapters get one each.
    const quotas = weights.map(() => 0)
    weights
      .map((weight, index) => ({ weight, index }))
      .sort((left, right) => right.weight - left.weight || left.index - right.index)
      .slice(0, total)
      .forEach((item) => { quotas[item.index] = 1 })
    return quotas
  }

  const cap = Math.ceil((1.5 * total) / count)
  const quotas = weights.map(() => 1)
  const open = new Set(weights.map((_, index) => index))
  let rest = total - count
  while (rest > 0 && open.size > 0) {
    const ids = [...open]
    const shares = largestRemainder(rest, ids.map((id) => Math.max(weights[id], 1)))
    let capped = false
    ids.forEach((id, position) => {
      const room = cap - quotas[id]
      if (shares[position] >= room) {
        quotas[id] += room
        rest -= room
        open.delete(id)
        capped = true
      }
    })
    if (!capped) {
      ids.forEach((id, position) => { quotas[id] += shares[position] })
      rest = 0
    }
  }
  return quotas
}

/**
 * Quota per lesson. One chapter (or no chapter info): even split over its lessons.
 * Several chapters: split over the chapters first (see splitAcrossChapters), then evenly over each chapter's
 * lessons, so a small paper does not drop the last chapters.
 */
export function splitQuotas(total: number, lessons: Array<{ chapterId?: string; weight?: number }>) {
  const chapterOrder: string[] = []
  const lessonsOf = new Map<string, number[]>()
  lessons.forEach((lesson, index) => {
    const key = lesson.chapterId ?? ''
    if (!lessonsOf.has(key)) {
      lessonsOf.set(key, [])
      chapterOrder.push(key)
    }
    lessonsOf.get(key)?.push(index)
  })
  if (chapterOrder.length <= 1) return splitAcrossLessons(total, lessons.length)

  const quotas = lessons.map(() => 0)
  const chapterQuotas = splitAcrossChapters(
    total,
    chapterOrder.map((key) => (lessonsOf.get(key) ?? []).reduce((sum, index) => sum + (lessons[index].weight ?? 1), 0)),
  )
  chapterOrder.forEach((key, chapterIndex) => {
    const indexes = lessonsOf.get(key) ?? []
    splitAcrossLessons(chapterQuotas[chapterIndex], indexes.length).forEach((quota, position) => {
      quotas[indexes[position]] = quota
    })
  })
  return quotas
}

function levelWeights(ratios: AllocationRatios) {
  return [ratios.recognize, ratios.understand, ratios.apply, ratios.applyHigh ?? 0]
}

export function countsForQuota(quota: number, ratios: AllocationRatios): AssignmentMatrixCounts {
  const [recognize, understand, apply, applyHigh] = largestRemainder(quota, levelWeights(ratios))
  const [mcq, trueFalse, essay] = largestRemainder(quota, [ratios.mcq, ratios.trueFalse, ratios.essay])
  return { recognize, understand, apply, applyHigh, mcq, trueFalse, essay }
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
    ...Array<Slot['level']>(counts.applyHigh).fill('applyHigh'),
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

export function spreadLessonCounts(
  knowledgeNodeIds: string[],
  counts: AssignmentMatrixCounts,
  levels?: Array<string | null>,
): KnowledgeNodeAllocation[] {
  if (knowledgeNodeIds.length === 0) return []
  const nodes = knowledgeNodeIds.map((id, index) => ({ id, level: levels?.[index] ?? null }))
  if (!nodes.some((node) => node.level)) {
    const buckets = nodes.map(() => [] as Slot[])
    slotsOf(counts).forEach((slot, index) => {
      buckets[index % buckets.length].push(slot)
    })
    return nodes.map((node, index) => ({
      knowledgeNodeId: node.id,
      counts: countsFromSlots(buckets[index]),
    }))
  }

  const buckets = new Map(nodes.map((node) => [node.id, [] as Slot[]]))
  const cursor = { recognize: 0, understand: 0, apply: 0, applyHigh: 0, fallback: 0 }
  for (const slot of slotsOf(counts)) {
    // Vận dụng cao goes to Vận dụng cao requirements first, else to any Vận dụng requirement (a harder use of it).
    const preferred = nodes.filter((node) => acceptsLevel(node.level, slot.level))
    const pool = preferred.length > 0 || slot.level !== 'applyHigh'
      ? preferred
      : nodes.filter((node) => acceptsLevel(node.level, 'apply'))
    const target = pool.length > 0
      ? pool[cursor[slot.level]++ % pool.length]
      : nodes[cursor.fallback++ % nodes.length]
    buckets.get(target.id)?.push(slot)
  }
  return nodes.map((node) => ({
    knowledgeNodeId: node.id,
    counts: countsFromSlots(buckets.get(node.id) ?? []),
  }))
}

function acceptsLevel(requirementLevel: string | null, slotLevel: Slot['level']) {
  if (slotLevel === 'recognize') return requirementLevel === 'Recognize'
  if (slotLevel === 'understand') return requirementLevel === 'Understand'
  if (slotLevel === 'applyHigh') return requirementLevel === 'ApplyHigh'
  return requirementLevel === 'Apply' || requirementLevel === 'ApplyHigh'
}

export function requirementLevelMatches(requirementLevel: string | null | undefined, questionLevel: string | null | undefined) {
  if (!questionLevel) return true
  if (!requirementLevel) return false
  if (questionLevel === 'Apply') return requirementLevel === 'Apply' || requirementLevel === 'ApplyHigh'
  if (questionLevel === 'ApplyHigh') return requirementLevel === 'ApplyHigh' || requirementLevel === 'Apply'
  return requirementLevel === questionLevel
}

export function assignedQuestionLevel(counts: AssignmentMatrixCounts) {
  const levels = [
    counts.recognize > 0 ? 'Recognize' : null,
    counts.understand > 0 ? 'Understand' : null,
    counts.apply > 0 ? 'Apply' : null,
    counts.applyHigh > 0 ? 'ApplyHigh' : null,
  ].filter((level) => level !== null)
  return levels.length === 1 ? levels[0] : null
}

const LEVEL_ORDER: Slot['level'][] = ['recognize', 'understand', 'apply', 'applyHigh']

function lessonLevelChoices(levels: Array<string | null> | undefined) {
  const present = new Set<Slot['level']>()
  for (const level of levels ?? []) {
    if (level === 'Recognize') present.add('recognize')
    else if (level === 'Understand') present.add('understand')
    else if (level === 'Apply' || level === 'ApplyHigh') {
      // A lesson that applies its knowledge can also take Vận dụng cao questions.
      present.add('apply')
      present.add('applyHigh')
    }
  }
  const choices = LEVEL_ORDER.filter((level) => present.has(level))
  return choices.length > 0 ? choices : null
}

function assignQuotaToAvailableLevels(
  quota: number,
  available: Slot['level'][],
  remaining: Record<Slot['level'], number>,
) {
  const counts = { recognize: 0, understand: 0, apply: 0, applyHigh: 0 }
  // Vận dụng cao shares the Vận dụng requirement, so both count as one level to cover.
  const group = (level: Slot['level']) => (level === 'applyHigh' ? 'apply' : level)
  const used: Record<string, number> = {}
  for (let index = 0; index < quota; index += 1) {
    // Cover each requirement level of the lesson once, then take the level the whole paper still
    // needs most, so the paper keeps its ratio.
    let best = available[0]
    for (const level of available) {
      const levelUse = used[group(level)] ?? 0
      const bestUse = used[group(best)] ?? 0
      const better = levelUse !== bestUse ? levelUse < bestUse : remaining[level] > remaining[best]
      if (better) best = level
    }
    counts[best] += 1
    used[group(best)] = (used[group(best)] ?? 0) + 1
    if (remaining[best] > 0) remaining[best] -= 1
  }
  return counts
}

function dealOntoQuotas(categoryCounts: number[], quotas: number[]) {
  const room = [...quotas]
  const placed = categoryCounts.map(() => quotas.map(() => 0))
  let cursor = 0
  for (let category = 0; category < categoryCounts.length; category += 1) {
    let left = categoryCounts[category]
    while (left > 0) {
      let placedOne = false
      for (let step = 0; step < quotas.length; step += 1) {
        const lesson = (cursor + step) % quotas.length
        if (room[lesson] <= 0) continue
        placed[category][lesson] += 1
        room[lesson] -= 1
        cursor = (lesson + 1) % quotas.length
        left -= 1
        placedOne = true
        break
      }
      if (!placedOne) break
    }
  }
  return placed
}

export function allocateLessons(
  lessons: LessonAllocationTarget[],
  total: number,
  ratios: AllocationRatios,
): LessonAllocation[] {
  const quotas = splitQuotas(
    total,
    lessons.map((lesson) => ({ chapterId: lesson.chapterId, weight: lesson.knowledgeNodeIds.length })),
  )
  const [recognize, understand, apply, applyHigh] = largestRemainder(total, levelWeights(ratios))
  const [mcq, trueFalse, essay] = largestRemainder(total, [ratios.mcq, ratios.trueFalse, ratios.essay])
  const levelChoices = lessons.map((lesson) => lessonLevelChoices(lesson.requirementLevels))
  const levels = levelChoices.some((choices) => choices !== null)
    ? [quotas.map(() => 0), quotas.map(() => 0), quotas.map(() => 0), quotas.map(() => 0)]
    : dealOntoQuotas([recognize, understand, apply, applyHigh], quotas)
  if (levelChoices.some((choices) => choices !== null)) {
    const remaining = { recognize, understand, apply, applyHigh }
    const order = levelChoices
      .map((choices, index) => ({ index, width: choices?.length ?? 99 }))
      .sort((left, right) => left.width - right.width || left.index - right.index)
    for (const item of order) {
      const available = levelChoices[item.index] ?? LEVEL_ORDER
      const assigned = assignQuotaToAvailableLevels(quotas[item.index] ?? 0, available, remaining)
      levels[0][item.index] = assigned.recognize
      levels[1][item.index] = assigned.understand
      levels[2][item.index] = assigned.apply
      levels[3][item.index] = assigned.applyHigh
    }
  }
  const types = dealOntoQuotas([mcq, trueFalse, essay], quotas)
  return lessons.map((lesson, index) => {
    const counts: AssignmentMatrixCounts = {
      recognize: levels[0][index] ?? 0,
      understand: levels[1][index] ?? 0,
      apply: levels[2][index] ?? 0,
      applyHigh: levels[3][index] ?? 0,
      mcq: types[0][index] ?? 0,
      trueFalse: types[1][index] ?? 0,
      essay: types[2][index] ?? 0,
    }
    return {
      lessonId: lesson.lessonId,
      quota: quotas[index],
      counts,
      nodes: quotas[index] > 0
        ? spreadLessonCounts(lesson.knowledgeNodeIds, counts, lesson.requirementLevels)
        : [],
    }
  })
}
