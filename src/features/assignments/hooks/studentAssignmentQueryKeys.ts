export const studentAssignmentKeys = {
  all: ['student-assignments'] as const,
  list: (classId: string | null) => [...studentAssignmentKeys.all, 'list', classId] as const,
  detail: (examId: string) => [...studentAssignmentKeys.all, 'detail', examId] as const,
}
