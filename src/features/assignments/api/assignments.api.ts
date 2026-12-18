import { stemVisualApi } from './stemVisual.api'
import { apiClient } from '@/services/api/apiClient'
import { assignmentEndpoints } from './assignmentEndpoints'
import type { TeacherAssignmentListItemResponseDto, TeacherAssignmentSummary } from '../types/assignment.types'
import type { AssignmentQuestion, UpdateAssignmentQuestionInput } from '../types/assignmentQuestion.types'
import type { ExamImportReviewQuestionResponseDto } from '../types/assignmentReview.types'
import { mapTeacherAssignmentsResponse } from '../services/assignmentMapper'
import { mapAssignmentQuestionResponse } from '../services/assignmentReviewMapper'
import type {
  UnpublishExamResultResponse,
} from '../types/assignmentGrading.types'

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
      expectedQuestionVersion: input.expectedQuestionVersion,
      expectedSnapshotHash: input.expectedSnapshotHash,
      expectedContentRevision: input.expectedContentRevision,
      questionType: input.questionType,
      score: input.score,
      orderIndex: input.orderIndex,
      explanation: input.explanation ?? null,
      rubric: input.rubric ? JSON.stringify(input.rubric) : null,
      updateTags: input.updateTags === true,
      curriculumNodeId: input.curriculumNodeId ?? null,
      cognitiveLevel: input.cognitiveLevel ?? null,
      tagConfirmed: input.tagConfirmed === true,
      dropFigure: input.dropFigure === true,
      ...(input.figureSource ? { figureSource: input.figureSource } : {}),
      choices: input.options.map((option, index) => ({
        optionId: option.optionId || null,
        content: option.content,
        label: option.label,
        isCorrect: Boolean(option.isCorrect),
        orderIndex: (option.orderIndex ?? 0) > 0 ? option.orderIndex! : index + 1,
      })),
    })
    const question = mapAssignmentQuestionResponse(response.data)
    const visual = input.expectedQuestionVersion ? await stemVisualApi.review(jobId, questionId) : null
    return visual ? { ...question, questionVersion: visual.questionVersion, snapshotHash: visual.snapshotHash } : question
  },

  async unpublish(assignmentId: string) {
    return (await apiClient.post<UnpublishExamResultResponse>(assignmentEndpoints.unpublish(assignmentId))).data
  },
}
