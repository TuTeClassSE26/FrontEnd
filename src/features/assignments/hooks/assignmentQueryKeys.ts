export const assignmentQueryKeys = {
  all: ['assignments'] as const,
  teacherList: (classId: string) => ['assignments', 'teacher', classId] as const,
  teacherImportDrafts: (classId: string) => ['assignments', 'teacher', classId, 'exam-import-drafts'] as const,
  importJobs: ['assignments', 'exam-imports'] as const,
  importJob: (jobId: string) => ['assignments', 'exam-imports', jobId] as const,
  importReview: (jobId: string) => ['assignments', 'exam-imports', jobId, 'review'] as const,
  stemVisual: (jobId: string, questionId: string, revision?: number) => ['assignments', 'exam-imports', jobId, 'questions', questionId, 'visuals', revision] as const,
  questionAiEdit: (jobId: string, editId: string) => ['assignments', 'exam-imports', jobId, 'ai-edits', editId] as const,
}

