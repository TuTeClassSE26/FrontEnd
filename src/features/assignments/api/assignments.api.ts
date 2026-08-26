import { apiClient } from '@/services/api/apiClient'
import { assignmentEndpoints } from './assignmentEndpoints'
import type { TeacherAssignmentSummary } from '../types/assignment.types'
import type { AssignmentQuestion, UpdateAssignmentQuestionInput } from '../types/assignmentQuestion.types'
import { mapTeacherAssignmentsResponse } from '../services/assignmentMapper'
import { mapAssignmentQuestionResponse } from '../services/assignmentReviewMapper'

export const assignmentsApi = {
  async getTeacherAssignments(classId: string): Promise<TeacherAssignmentSummary[]> {
    const response = await apiClient.get<TeacherAssignmentSummary[]>(assignmentEndpoints.teacherList, {
      params: { classId },
    })
    return mapTeacherAssignmentsResponse(response.data)
  },

  async updateQuestion(jobId: string, questionId: string, input: UpdateAssignmentQuestionInput): Promise<AssignmentQuestion> {
    const response = await apiClient.patch<AssignmentQuestion>(assignmentEndpoints.question(jobId, questionId), input)
    return mapAssignmentQuestionResponse(response.data)
  },
}
