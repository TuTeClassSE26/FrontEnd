import { useQuery } from '@tanstack/react-query'
import { teacherStudentListApi } from '../api/classStudents.api'

export interface ClassStudentOption {
  studentId: string
  fullName: string
  email: string
  avatarUrl: string | null
}

/** Active students of one class, for pickers (first 100, the API's page limit). */
export function useClassStudentOptions(classId: string | undefined) {
  return useQuery({
    queryKey: ['classes', 'student-options', classId ?? 'none'],
    enabled: Boolean(classId),
    queryFn: async (): Promise<ClassStudentOption[]> => {
      const data = await teacherStudentListApi.getStudents({ classId: classId!, status: 'Active', page: 1, pageSize: 100 })
      return data.items.map((row) => ({
        studentId: row.studentId,
        fullName: row.fullName,
        email: row.email,
        avatarUrl: row.avatarUrl,
      }))
    },
    retry: (attempt, error) => {
      const status = (error as { response?: { status?: number } }).response?.status
      return !(status && status >= 400 && status < 500) && attempt < 1
    },
  })
}
