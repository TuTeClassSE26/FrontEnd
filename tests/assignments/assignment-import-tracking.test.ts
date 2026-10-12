import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getTrackedAssignmentImportJobs, markAssignmentImportJobNotified, removeTrackedAssignmentImportJob, subscribeTrackedAssignmentImportJobs, trackAssignmentImportJob } from '@/features/assignments/services/assignmentImportJobStorage'

describe('assignment background tracking storage', () => {
  beforeEach(() => getTrackedAssignmentImportJobs().forEach((job) => removeTrackedAssignmentImportJob(job.jobId)))
  it('persists jobs newest first without duplicates', () => {
    const oldJob = { jobId: 'old', examName: 'Đề cũ', classId: 'c-1', createdAt: '2026-08-25T08:00:00.000Z' }
    trackAssignmentImportJob(oldJob); trackAssignmentImportJob(oldJob)
    trackAssignmentImportJob({ jobId: 'new', examName: 'Đề mới', classId: 'c-1', createdAt: '2026-08-25T09:00:00.000Z' })
    expect(getTrackedAssignmentImportJobs().map((job) => job.jobId)).toEqual(['new', 'old'])
    markAssignmentImportJobNotified('new', 'REVIEW_REQUIRED')
    expect(getTrackedAssignmentImportJobs()[0].lastNotifiedStatus).toBe('REVIEW_REQUIRED')
  })
  it('notifies subscribers when tracking changes', () => {
    const listener = vi.fn(); const unsubscribe = subscribeTrackedAssignmentImportJobs(listener)
    trackAssignmentImportJob({ jobId: 'job', examName: 'Đề', classId: 'c', createdAt: new Date().toISOString() })
    removeTrackedAssignmentImportJob('job'); unsubscribe()
    expect(listener).toHaveBeenCalledTimes(2)
  })
})
