import { useQuery } from '@tanstack/react-query'
import { teacherGradingApi } from '../api/teacherGrading.api'
import { teacherGradingQueryKeys } from './teacherGradingQueryKeys'

export function useStructuredDocxPreview(options: {
  enabled: boolean
  assignmentId?: string
  attemptId?: string
  questionId?: string
  attachmentId?: string
}) {
  const assignmentId = options.assignmentId ?? ''
  const attemptId = options.attemptId ?? ''
  const questionId = options.questionId ?? ''
  const attachmentId = options.attachmentId ?? ''
  return useQuery({
    queryKey: teacherGradingQueryKeys.docxPreview(assignmentId, attemptId, questionId, attachmentId),
    queryFn: () => teacherGradingApi.getDocxPreview(assignmentId, attemptId, questionId, attachmentId),
    enabled: options.enabled && Boolean(assignmentId && attemptId && questionId && attachmentId),
    staleTime: Infinity,
    retry: 1,
  })
}
