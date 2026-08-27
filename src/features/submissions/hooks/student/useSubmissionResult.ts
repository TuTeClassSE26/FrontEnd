import { useQuery } from '@tanstack/react-query'
import { getStudentAttemptResult, studentAttemptKeys } from '../../api/studentAttempts.api'

export function useSubmissionResult(attemptId: string) {
  return useQuery({
    queryKey: studentAttemptKeys.result(attemptId),
    queryFn: () => getStudentAttemptResult(attemptId),
    enabled: Boolean(attemptId),
    retry: false,
  })
}
