import type { Rubric } from '../types/essayGrading.types'

type RubricSource = 'generated' | 'persisted' | 'local'
// UI provenance stays outside backend DTOs, including across editor remounts.
const sources = new WeakMap<object, RubricSource>()
const reconciledSnapshots = new WeakSet<object>()

export function markRubricReconciled(rubric: Rubric | null | undefined) {
  if (rubric) reconciledSnapshots.add(rubric)
}

export function isRubricReconciled(rubric: Rubric | null | undefined) {
  return Boolean(rubric && reconciledSnapshots.has(rubric))
}

export function withRubricSource<T extends object>(rubric: T, source: RubricSource): T {
  sources.set(rubric, source)
  return rubric
}

export function persistedRubricId(rubric?: Rubric | null): string | null {
  if (!rubric || sources.get(rubric) === 'generated' || sources.get(rubric) === 'local') return null
  const id = String(rubric.rubricId ?? (rubric as unknown as { RubricId?: string }).RubricId ?? '').trim().toLowerCase()
  return id && !id.startsWith('rubric-') ? id : null
}
