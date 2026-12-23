import { apiClient } from '@/services/api/apiClient'
import { classEndpoints } from '@/features/classes/api/classEndpoints'
import type { StudentOverview } from '@/features/enrollments/types/studentOverview.types'

export async function getStudentOverview(classId?: string) {
  return (await apiClient.get<StudentOverview>('/api/classes/student-overview', {
    params: classId ? { classId } : undefined,
  })).data
}

export async function leaveClass(classId: string) {
  return (await apiClient.post(classEndpoints.leaveClass(classId))).data
}
