import { useEffect, useSyncExternalStore } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { examImportsApi } from '../api/examImports.api'
import type { CreateExamImportInput, ExamImportJob, UpdateExamQuestionInput } from '../types/examImport.types'
import {
  getTrackedExamImportJobs,
  removeTrackedExamImportJob,
  subscribeTrackedExamImportJobs,
  trackExamImportJob,
} from '../services/examImportJobStorage'
import { assignmentQueryKeys } from './assignmentQueryKeys'

const isProcessing = (job?: ExamImportJob) => job?.status === 'QUEUED' || job?.status === 'PROCESSING'

export function useCreateExamImport() {
  return useMutation({
    mutationFn: (input: CreateExamImportInput) => examImportsApi.create(input),
    onSuccess: (response, input) => trackExamImportJob({
      jobId: response.jobId,
      examName: input.examName,
      classId: input.classId,
      createdAt: new Date().toISOString(),
    }),
  })
}

export function useExamImportJob(jobId?: string, polling = true) {
  return useQuery({
    queryKey: assignmentQueryKeys.importJob(jobId ?? ''),
    queryFn: () => examImportsApi.getJob(jobId!),
    enabled: Boolean(jobId),
    refetchInterval: polling ? (query) => isProcessing(query.state.data) ? 2_000 : false : false,
  })
}

export function useTrackedExamImportJobs() {
  return useSyncExternalStore(subscribeTrackedExamImportJobs, getTrackedExamImportJobs, () => [])
}

export function useRememberExamImportJob(job?: ExamImportJob) {
  useEffect(() => {
    if (!job || job.status === 'PUBLISHED') return
    trackExamImportJob({
      jobId: job.jobId,
      examName: job.examName,
      classId: job.classId,
      createdAt: new Date().toISOString(),
    })
  }, [job])
}

export function useExamImportReview(jobId?: string, enabled = true) {
  return useQuery({
    queryKey: assignmentQueryKeys.importReview(jobId ?? ''),
    queryFn: () => examImportsApi.getReview(jobId!),
    enabled: Boolean(jobId) && enabled,
  })
}

export function useUpdateExamQuestion(jobId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ questionId, input }: { questionId: string; input: UpdateExamQuestionInput }) =>
      examImportsApi.updateQuestion(jobId, questionId, input),
    onSuccess: (question) => {
      queryClient.setQueryData(assignmentQueryKeys.importReview(jobId), (current: unknown) => {
        if (!current || typeof current !== 'object') return current
        const review = current as { questions?: typeof question[] }
        if (!Array.isArray(review.questions)) return current
        return { ...review, questions: review.questions.map((item) => item.questionId === question.questionId ? question : item) }
      })
    },
  })
}

export function useVerifyExamImport(jobId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => examImportsApi.verify(jobId),
    onSuccess: (job) => queryClient.setQueryData(assignmentQueryKeys.importJob(jobId), job),
  })
}

export function usePublishExamImport(jobId: string, classId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => examImportsApi.publish(jobId),
    onSuccess: async () => {
      removeTrackedExamImportJob(jobId)
      if (classId) await queryClient.invalidateQueries({ queryKey: assignmentQueryKeys.teacherList(classId) })
    },
  })
}
