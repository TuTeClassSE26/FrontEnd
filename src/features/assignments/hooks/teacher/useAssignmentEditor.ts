import { useMutation, useQueryClient } from '@tanstack/react-query'
import { assignmentsApi } from '../../api/assignments.api'
import type { AssignmentReview } from '../../types/assignmentReview.types'
import type { UpdateAssignmentQuestionInput } from '../../types/assignmentQuestion.types'
import { assignmentQueryKeys } from '../assignmentQueryKeys'

export function useAssignmentEditor(jobId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ questionId, input }: { questionId: string; input: UpdateAssignmentQuestionInput }) =>
      assignmentsApi.updateQuestion(jobId, questionId, input),
    onSuccess: (question) => {
      queryClient.setQueryData<AssignmentReview>(assignmentQueryKeys.importReview(jobId), (review) => review
        ? { ...review, questions: review.questions.map((item) => item.questionId === question.questionId ? question : item) }
        : review)
    },
  })
}
