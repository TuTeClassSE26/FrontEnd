import { useQuery } from '@tanstack/react-query'
import { getStudentAttempt } from '../../api/studentAttempts.api'
import { studentAttemptKeys } from '../submissionQueryKeys'

export function useStudentAttempt(attemptId: string, captureHydrationVersion: () => number) {
  return useQuery({
    queryKey: studentAttemptKeys.detail(attemptId),
    queryFn: async () => {
      const hydrationVersion = captureHydrationVersion()
      return { ...await getStudentAttempt(attemptId), hydrationVersion }
    },
    enabled: Boolean(attemptId),
    retry: false,
    refetchOnWindowFocus: true,
  })
}
