export const studentAttemptKeys = {
  all: ['student-attempts'] as const,
  detail: (attemptId: string) => [...studentAttemptKeys.all, 'detail', attemptId] as const,
  result: (attemptId: string) => [...studentAttemptKeys.all, 'result', attemptId] as const,
}

export const teacherAntiCheatKeys = {
  report: (assignmentId: string, page: number) => ['teacher-anti-cheat', assignmentId, 'report', page] as const,
  history: (assignmentId: string, attemptId: string, page: number) => ['teacher-anti-cheat', assignmentId, 'history', attemptId, page] as const,
}
