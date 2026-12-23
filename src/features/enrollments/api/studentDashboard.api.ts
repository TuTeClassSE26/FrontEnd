import { apiClient } from '@/services/api/apiClient'
import type { StudentDashboard, StudentDashboardRange } from '../types/studentDashboard.types'

export async function getStudentDashboard(classId: string | undefined, range: StudentDashboardRange) {
  return (await apiClient.get<StudentDashboard>('/api/student/dashboard', {
    params: { ...(classId ? { classId } : {}), range },
  })).data
}
