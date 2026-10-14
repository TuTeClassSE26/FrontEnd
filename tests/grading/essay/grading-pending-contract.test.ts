import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setBatchRubricJobId, matchesBatchRubricJob, markBatchRubricPending, clearBatchRubricPending, failBatchRubricPending, isBatchRubricPending, isBatchRubricCompleted } from '@/features/assignments/utils/batchRubricStore'
import { acknowledgeBatchAiQueue, handleBatchAiGradingEvent, expireBatchAiGradingPending, getBatchAiGradingState, captureBatchAiBaseline, reconcileBatchAiResults, markBatchAiGradingPending, clearBatchAiGradingPending, failBatchAiGradingPending, isBatchAiGradingPending, isBatchAiGradingCompleted } from '@/features/grading/services/batchAiGradingStore'

describe('durable pending state contract', () => {
  beforeEach(() => { sessionStorage.clear() })

  it('counts a student only after every essay answer has a fresh result', () => {
    const data = {
      questions: ['q1', 'q2', 'q3'].map(questionId => ({ questionId, type: 'essay' })),
      students: ['s1', 's2'].map(studentId => ({ studentId,
        answers: ['q1', 'q2', 'q3'].map(questionId => ({ questionId, aiSuggestedScore: 1, aiFeedbackJson: 'old' })),
      })),
    }
    const token = markBatchAiGradingPending('id')
    captureBatchAiBaseline('id', data, token)
    acknowledgeBatchAiQueue('id', 6, token, undefined, 2)
    data.students[0].answers[0].aiFeedbackJson = 'new'
    data.students[0].answers[1].aiFeedbackJson = 'new'
    expect(reconcileBatchAiResults('id', data)).toMatchObject({ completed: 2, completedStudents: 0, totalStudents: 2 })
    data.students[0].answers[2].aiFeedbackJson = 'new'
    expect(reconcileBatchAiResults('id', data)).toMatchObject({ completedStudents: 1, totalStudents: 2 })
    // Repeating a snapshot/event cannot count the same student twice.
    handleBatchAiGradingEvent('id', { assignmentId: 'id', submissionId: 's1', eventId: 'event', status: 'COMPLETED' })
    expect(reconcileBatchAiResults('id', data).completedStudents).toBe(1)
    expect(isBatchAiGradingPending('id')).toBe(true)
    data.students[1].answers.forEach(answer => { answer.aiFeedbackJson = 'new' })
    expect(reconcileBatchAiResults('id', data)).toMatchObject({ completedStudents: 2, totalStudents: 2 })
    expect(isBatchAiGradingCompleted('id')).toBe(true)
  })

  it('rejects a late completion from an older rubric job', () => {
    markBatchRubricPending('id')
    setBatchRubricJobId('id', 'new-job')
    expect(matchesBatchRubricJob('id', 'old-job')).toBe(false)
    expect(matchesBatchRubricJob('ID', 'NEW-JOB')).toBe(true)
    expect(isBatchRubricPending('id')).toBe(true)
  })

  it('matches rubric storage IDs regardless of GUID casing', () => {
    markBatchRubricPending('ABC-123')
    expect(isBatchRubricPending('abc-123')).toBe(true)
    clearBatchRubricPending('abc-123')
    expect(isBatchRubricPending('ABC-123')).toBe(false)
    expect(isBatchRubricCompleted('ABC-123')).toBe(true)
  })

  it('failure removes a previous completion rather than reporting success', () => {
    clearBatchRubricPending('id')
    failBatchRubricPending('id')
    expect(isBatchRubricCompleted('id')).toBe(false)
    clearBatchAiGradingPending('ID')
    failBatchAiGradingPending('id')
    expect(isBatchAiGradingCompleted('ID')).toBe(false)
  })

  it('expiry ends waiting without inventing a terminal backend outcome', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1000)
    markBatchRubricPending('id')
    vi.spyOn(Date, 'now').mockReturnValue(302000)
    expect(isBatchRubricPending('id')).toBe(false)
    expect(isBatchRubricCompleted('id')).toBe(false)
  })

  it('expires legacy pending state without timestamps', () => {
    sessionStorage.setItem('batch_rubric_pending_id', 'true')
    expect(isBatchRubricPending('id')).toBe(false)
  })

  it('does not finish a regrade from unchanged old scores', () => {
    const before = { questions: [{ questionId: 'q', type: 'essay' }], students: [{ studentId: 's', answers: [{ questionId: 'q', aiSuggestedScore: 5, aiFeedbackJson: 'old' }] }] }
    const token = markBatchAiGradingPending('id')
    captureBatchAiBaseline('id', before, token)
    acknowledgeBatchAiQueue('id', 1, token)
    expect(reconcileBatchAiResults('id', before).completed).toBe(0)
    expect(isBatchAiGradingPending('id')).toBe(true)
    const after = { ...before, students: [{ studentId: 's', answers: [{ questionId: 'q', aiSuggestedScore: 6, aiFeedbackJson: 'new' }] }] }
    expect(reconcileBatchAiResults('id', after).completed).toBe(1)
    expect(isBatchAiGradingCompleted('id')).toBe(true)
  })

  it('keeps grading pending until an owner reconciles results', () => {
    markBatchAiGradingPending('ID')
    expect(isBatchAiGradingPending('id')).toBe(true)
    expect(isBatchAiGradingCompleted('id')).toBe(false)
  })
  it('does not treat missing answer rows or a queued subset as all completed', () => {
    const data = { questions: [{ questionId: 'Q', type: 'essay' }], students: [{ studentId: 'S', answers: [] }] }
    const token = markBatchAiGradingPending('id')
    captureBatchAiBaseline('id', data, token)
    acknowledgeBatchAiQueue('id', 2, token)
    const after = { ...data, students: [{ studentId: 's', answers: [{ questionId: 'q', aiSuggestedScore: 0 }] }] }
    expect(reconcileBatchAiResults('id', after).completed).toBe(1)
    expect(isBatchAiGradingPending('id')).toBe(true)
  })

  it('does not count removal of AI results as a completed evaluation', () => {
    const data = { questions: [{ questionId: 'q', type: 'essay' }], students: [{ studentId: 's', answers: [{ questionId: 'q', aiSuggestedScore: 5 }] }] }
    const token = markBatchAiGradingPending('id')
    captureBatchAiBaseline('id', data, token)
    acknowledgeBatchAiQueue('id', 1, token)
    expect(reconcileBatchAiResults('id', { ...data, students: [{ studentId: 's', answers: [] }] }).completed).toBe(0)
    expect(isBatchAiGradingPending('id')).toBe(true)
  })

  it('normalizes nested failures and retains other submissions while deduplicating errors', () => {
    const token = markBatchAiGradingPending('ID')
    acknowledgeBatchAiQueue('id', 2, token, 'JOB')
    const payload = { eventId: 'EVENT', notification: { data: { assignment_id: ' ID ', batch_job_id: 'job', submission_id: 's', Status: 'failed', error_message: 'Timeout' } } }
    expect(handleBatchAiGradingEvent('id', payload)).toEqual({ terminal: false, error: 'Timeout' })
    expect(isBatchAiGradingPending('id')).toBe(true)
    expect(handleBatchAiGradingEvent('id', payload).error).toBeUndefined()
    expect(handleBatchAiGradingEvent('id', { data: { assignmentId: 'ID', batchJobId: 'JOB', status: 'FAILED' } }).terminal).toBe(true)
    expect(getBatchAiGradingState('id')).toBe('failed')
    expect(isBatchAiGradingCompleted('id')).toBe(false)
  })

  it('keeps pending on item completion, uncertain failure, rubric and old-job events', () => {
    const token = markBatchAiGradingPending('id')
    acknowledgeBatchAiQueue('id', 2, token, 'job')
    for (const payload of [
      { assignmentId: 'id', submissionId: 's', completedCount: 2, totalCount: 2, status: 'COMPLETED' },
      { assignmentId: 'id', status: 'FAILED' },
      { assignmentId: 'id', batchJobId: 'job', type: 'RUBRIC_GENERATED', status: 'FAILED' },
      { assignmentId: 'id', batchJobId: 'old-job', status: 'FAILED' },
    ]) expect(handleBatchAiGradingEvent('id', payload).terminal).toBe(false)
    expect(isBatchAiGradingPending('id')).toBe(true)
  })

  it('ignores a previous HTTP request and expires waiting as unknown even during network failures', () => {
    const old = markBatchAiGradingPending('id')
    const current = markBatchAiGradingPending('ID')
    failBatchAiGradingPending('id', old)
    acknowledgeBatchAiQueue('id', 1, old)
    expect(isBatchAiGradingPending('id')).toBe(true)
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 301_000)
    expect(expireBatchAiGradingPending('id')).toBe(true)
    expect(getBatchAiGradingState('id')).toBe('unknown')
    expect(isBatchAiGradingCompleted('id')).toBe(false)
    expect(current).not.toBe(old)
  })

})
