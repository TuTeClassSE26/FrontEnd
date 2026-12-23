import { useState } from 'react'
import type { ClassStatusFilter, TeacherClassFilterController } from '../types/class.types'
import { useTeacherClasses } from './useTeacherClasses'

function nextClassStatus(current: ClassStatusFilter): ClassStatusFilter {
  if (current === 'All') return 'Active'
  if (current === 'Active') return 'Completed'
  if (current === 'Completed') return 'Cancelled'
  return 'All'
}

export function useTeacherClassFilter(): TeacherClassFilterController {
  const [status, setStatus] = useState<ClassStatusFilter>('Active')
  const query = useTeacherClasses(status)

  return {
    status,
    classes: query.data ?? [],
    isLoading: query.isLoading || query.isFetching,
    error: query.error instanceof Error ? query.error : null,
    cycleStatus: () => setStatus(nextClassStatus),
    retry: () => {
      void query.refetch()
    },
  }
}
