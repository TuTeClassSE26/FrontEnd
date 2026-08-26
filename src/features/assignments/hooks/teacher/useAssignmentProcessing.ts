import { useEffect, useSyncExternalStore } from 'react'
import { useQuery } from '@tanstack/react-query'
import { assignmentImportApi } from '../../api/assignmentImport.api'
import {
  getTrackedAssignmentImportJobs,
  subscribeTrackedAssignmentImportJobs,
  trackAssignmentImportJob,
} from '../../services/assignmentImportJobStorage'
import type { AssignmentImportJob } from '../../types/assignmentImport.types'
import { assignmentQueryKeys } from '../assignmentQueryKeys'

const isProcessing = (job?: AssignmentImportJob) => job?.status === 'QUEUED' || job?.status === 'PROCESSING'

export function useAssignmentProcessing(jobId?: string, polling = true) {
  return useQuery({
    queryKey: assignmentQueryKeys.importJob(jobId ?? ''),
    queryFn: () => assignmentImportApi.getJob(jobId!),
    enabled: Boolean(jobId),
    refetchInterval: polling ? (query) => isProcessing(query.state.data) ? 2_000 : false : false,
  })
}

export function useTrackedAssignmentImportJobs() {
  return useSyncExternalStore(subscribeTrackedAssignmentImportJobs, getTrackedAssignmentImportJobs, () => [])
}

export function useRememberAssignmentImportJob(job?: AssignmentImportJob) {
  useEffect(() => {
    if (!job || job.status === 'PUBLISHED') return
    trackAssignmentImportJob({
      jobId: job.jobId,
      examName: job.examName,
      classId: job.classId,
      createdAt: new Date().toISOString(),
    })
  }, [job])
}
