import type { TeacherAssignmentSummary } from '../types/assignment.types'

export function mapTeacherAssignmentsResponse(value: unknown): TeacherAssignmentSummary[] {
  if (!Array.isArray(value)) throw new Error('Phản hồi danh sách bài tập không hợp lệ.')
  return value.map((item, index) => {
    if (!item || typeof item !== 'object') throw new Error(`Bài tập tại vị trí ${index} không hợp lệ.`)
    const assignment = item as TeacherAssignmentSummary
    if (typeof assignment.assignmentId !== 'string' || typeof assignment.classId !== 'string' || typeof assignment.title !== 'string') {
      throw new Error(`Bài tập tại vị trí ${index} thiếu dữ liệu bắt buộc.`)
    }
    return assignment
  })
}
