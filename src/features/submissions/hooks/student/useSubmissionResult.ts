import { useQuery } from '@tanstack/react-query'
import { getStudentAttemptResult } from '../../api/studentAttempts.api'
import { studentAttemptKeys } from '../submissionQueryKeys'

export function useSubmissionResult(attemptId: string) {
  return useQuery({
    queryKey: studentAttemptKeys.result(attemptId),
    queryFn: () => getStudentAttemptResult(attemptId),
    enabled: Boolean(attemptId),
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  })
}
