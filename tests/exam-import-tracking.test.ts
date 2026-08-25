import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getTrackedExamImportJobs,
  markExamImportJobNotified,
  removeTrackedExamImportJob,
  subscribeTrackedExamImportJobs,
  trackExamImportJob,
} from '@/features/assignments/services/examImportJobStorage'

describe('exam import background tracking storage', () => {
  beforeEach(() => {
    getTrackedExamImportJobs().forEach((job) => removeTrackedExamImportJob(job.jobId))
  })

  it('persists active jobs and restores the newest job first', () => {
    trackExamImportJob({ jobId: 'job-old', examName: 'Đề cũ', classId: 'class-1', createdAt: '2026-08-25T08:00:00.000Z' })
    trackExamImportJob({ jobId: 'job-new', examName: 'Đề mới', classId: 'class-2', createdAt: '2026-08-25T09:00:00.000Z' })

    expect(getTrackedExamImportJobs().map((job) => job.jobId)).toEqual(['job-new', 'job-old'])
    expect(JSON.parse(localStorage.getItem('tuteclass.assignments.exam-import-jobs.v1') ?? '[]')).toHaveLength(2)
  })

  it('does not duplicate a job and records notification state once', () => {
    const job = { jobId: 'job-1', examName: 'Đề giữa kỳ', classId: 'class-1', createdAt: '2026-08-25T09:00:00.000Z' }
    trackExamImportJob(job)
    trackExamImportJob(job)
    markExamImportJobNotified(job.jobId, 'REVIEW_REQUIRED')

    expect(getTrackedExamImportJobs()).toEqual([{ ...job, lastNotifiedStatus: 'REVIEW_REQUIRED' }])
  })

  it('notifies subscribers and removes terminal jobs', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeTrackedExamImportJobs(listener)
    trackExamImportJob({ jobId: 'job-1', examName: 'Đề cuối kỳ', classId: 'class-1', createdAt: '2026-08-25T09:00:00.000Z' })
    removeTrackedExamImportJob('job-1')
    unsubscribe()

    expect(listener).toHaveBeenCalledTimes(2)
    expect(getTrackedExamImportJobs()).toEqual([])
  })
})
