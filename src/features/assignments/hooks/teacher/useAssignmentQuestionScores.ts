import { useMutation, useQueryClient } from '@tanstack/react-query'
import { assignmentImportApi } from '../../api/assignmentImport.api'
import { assignmentQueryKeys } from '../assignmentQueryKeys'
import type { AssignmentReview } from '../../types/assignmentReview.types'

export function useAssignmentQuestionScores(jobId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (questions: Array<{ questionId: string; score: number }>) => assignmentImportApi.updateQuestionScores(jobId, { questions }),
    onSuccess: (result) => {
      const scores = new Map(result.questions.map((question) => [question.questionId, question.score]))
      queryClient.setQueryData<AssignmentReview>(assignmentQueryKeys.importReview(jobId), (review) => review
        ? { ...review, questions: review.questions.map((question) => ({ ...question, score: scores.get(question.questionId) ?? question.score })) }
        : review)
    },
  })
}
