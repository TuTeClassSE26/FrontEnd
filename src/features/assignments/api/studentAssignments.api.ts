import { apiClient } from '@/services/api/apiClient'
import type { StudentExamDetailResponse, StudentExamSummaryResponse } from '../types/studentExamApi.types'

export async function getStudentExams(classId?: string): Promise<StudentExamSummaryResponse[]> {
  return (await apiClient.get<StudentExamSummaryResponse[]>('/api/student/exams', {
    params: classId ? { classId } : undefined,
  })).data
}

export async function getStudentExamDetail(examId: string): Promise<StudentExamDetailResponse> {
  return (await apiClient.get<StudentExamDetailResponse>(`/api/student/exams/${examId}`)).data
}

export const studentAssignmentKeys = {
  all: ['student-assignments'] as const,
  list: (classId: string | null) => [...studentAssignmentKeys.all, 'list', classId] as const,
  detail: (examId: string) => [...studentAssignmentKeys.all, 'detail', examId] as const,
}
