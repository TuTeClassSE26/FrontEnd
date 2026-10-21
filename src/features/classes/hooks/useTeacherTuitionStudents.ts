import { useQuery } from '@tanstack/react-query'
import { teacherStudentListApi } from '../api/classStudents.api'

export function useTeacherTuitionStudents(classId?: string) {
  return useQuery({
    queryKey: ['teacher-class-students-panel', classId],
    enabled: Boolean(classId),
    queryFn: () => teacherStudentListApi.getStudents({ classId: classId!, page: 1, pageSize: 100 }),
  })
}
