import { apiClient } from '@/services/api/apiClient'
import { assignmentEndpoints } from './assignmentEndpoints'
import type { TeacherAssignmentSummary } from '../types/assignment.types'

export const assignmentsApi = {
  async getTeacherAssignments(classId: string): Promise<TeacherAssignmentSummary[]> {
    const response = await apiClient.get<TeacherAssignmentSummary[]>(assignmentEndpoints.teacherList, {
      params: { classId },
    })
    if (!Array.isArray(response.data)) throw new Error('Phản hồi danh sách bài tập không hợp lệ.')
    return response.data
  },
}

