import { apiClient } from '@/services/api/apiClient'
import type { AntiCheatPage, TeacherAntiCheatAttempt, TeacherViolation } from '../types/teacherAntiCheat.types'
export async function getTeacherAntiCheatReport(assignmentId: string, page: number, pageSize = 20) {
  return (await apiClient.get<AntiCheatPage<TeacherAntiCheatAttempt>>(`/api/assignments/${assignmentId}/anti-cheat-report`,
    { params: { page, pageSize } })).data
}
export async function getTeacherAttemptViolations(assignmentId: string, attemptId: string, page: number, pageSize = 20) {
  return (await apiClient.get<AntiCheatPage<TeacherViolation>>(`/api/assignments/${assignmentId}/attempts/${attemptId}/violations`,
    { params: { page, pageSize } })).data
}
