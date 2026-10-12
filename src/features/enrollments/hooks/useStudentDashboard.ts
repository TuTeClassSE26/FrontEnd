import { useQuery } from '@tanstack/react-query'
import { getStudentDashboard } from '../api/studentDashboard.api'
import type { StudentDashboardRange } from '../types/studentDashboard.types'

export function useStudentDashboard(classId: string | null, range: StudentDashboardRange) {
  return useQuery({
    queryKey: ['student', 'dashboard', classId, range],
    queryFn: () => getStudentDashboard(classId ?? undefined, range),
    staleTime: 30_000,
  })
}
