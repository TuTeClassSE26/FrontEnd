import { apiClient } from '@/services/api/apiClient'
import { assignmentEndpoints } from './assignmentEndpoints'
import type { TeacherAssignmentListItemResponseDto, TeacherAssignmentSummary } from '../types/assignment.types'
import type { AssignmentQuestion, UpdateAssignmentQuestionInput } from '../types/assignmentQuestion.types'
import type { ExamImportReviewQuestionResponseDto } from '../types/assignmentReview.types'
import { mapTeacherAssignmentsResponse } from '../services/assignmentMapper'
import { mapAssignmentQuestionResponse } from '../services/assignmentReviewMapper'

export const assignmentsApi = {
  async getTeacherAssignments(classId: string): Promise<TeacherAssignmentSummary[]> {
    const response = await apiClient.get<TeacherAssignmentListItemResponseDto[]>(assignmentEndpoints.teacherList, {
      params: { classId },
    })
    return mapTeacherAssignmentsResponse(response.data)
  },

  async updateQuestion(jobId: string, questionId: string, input: UpdateAssignmentQuestionInput): Promise<AssignmentQuestion> {
    const response = await apiClient.patch<ExamImportReviewQuestionResponseDto>(assignmentEndpoints.question(jobId, questionId), {
      content: input.content,
      questionType: input.questionType,
      score: input.score,
      orderIndex: input.orderIndex,
      explanation: input.explanation ?? null,
      choices: input.options.map((option, index) => ({
        optionId: option.optionId || null,
        content: option.content,
        isCorrect: Boolean(option.isCorrect),
        orderIndex: (option.orderIndex ?? 0) > 0 ? option.orderIndex! : index + 1,
      })),
    })
    return mapAssignmentQuestionResponse(response.data)
  },
}
