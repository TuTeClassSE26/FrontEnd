export const studentAttemptKeys = {
  all: ['student-attempts'] as const,
  detail: (attemptId: string) => [...studentAttemptKeys.all, 'detail', attemptId] as const,
  result: (attemptId: string) => [...studentAttemptKeys.all, 'result', attemptId] as const,
}
