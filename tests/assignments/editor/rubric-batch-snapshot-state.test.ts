import { beforeEach, expect, it } from 'vitest'
import { getBatchRubricProgress, isBatchRubricCompleted, isBatchRubricPending, markBatchRubricPending, reconcileBatchRubricSnapshot } from '@/features/assignments/utils/batchRubricStore'

beforeEach(() => sessionStorage.clear())
const rubric = { steps: [{ description: 'AI step', maxScore: 5 }], updatedAt: 'new' }

it('clears shared pending when HTTP has changed rubrics for every requested question', () => {
  markBatchRubricPending('job', { q1: 'null', q2: 'null' })
  expect(reconcileBatchRubricSnapshot('job', [{ questionId: 'q1', rubric }])).toBe(false)
  expect(getBatchRubricProgress('job', [{ questionId: 'q1', rubric }])).toBe(1)
  expect(isBatchRubricPending('job')).toBe(true)
  expect(reconcileBatchRubricSnapshot('job', [{ questionId: 'q1', rubric }, { questionId: 'q2', rubric }])).toBe(true)
  expect(isBatchRubricPending('job')).toBe(false)
  expect(isBatchRubricCompleted('job')).toBe(true)
})

it('does not complete regeneration just because existing rubrics are nonempty', () => {
  markBatchRubricPending('job', { q1: JSON.stringify(rubric) })
  expect(reconcileBatchRubricSnapshot('job', [{ questionId: 'q1', rubric }])).toBe(false)
  expect(isBatchRubricPending('job')).toBe(true)
})

it('does not use an older generation baseline for a replacement request', () => {
  markBatchRubricPending('job', { q1: 'null' })
  markBatchRubricPending('job', { q1: JSON.stringify(rubric) })
  expect(reconcileBatchRubricSnapshot('job', [{ questionId: 'q1', rubric }])).toBe(false)
})
