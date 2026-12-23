export const assignmentEndpoints = {
  teacherList: '/api/assignments',
  imports: '/api/exam-imports',
  aiGenerate: '/api/exam-imports/ai-generate',
  teacherImportDrafts: '/api/exam-imports',
  importJob: (jobId: string) => `/api/exam-imports/${encodeURIComponent(jobId)}`,
  review: (jobId: string) => `/api/exam-imports/${encodeURIComponent(jobId)}/review`,
  question: (jobId: string, questionId: string) =>
    `/api/exam-imports/${encodeURIComponent(jobId)}/questions/${encodeURIComponent(questionId)}`,
  questionAiEdits: (jobId: string, questionId: string) =>
    `/api/exam-imports/${encodeURIComponent(jobId)}/questions/${encodeURIComponent(questionId)}/ai-edits`,
  questionAiEdit: (jobId: string, editId: string) =>
    `/api/exam-imports/${encodeURIComponent(jobId)}/ai-edits/${encodeURIComponent(editId)}`,
  figures: (jobId: string) => `/api/exam-imports/${encodeURIComponent(jobId)}/figures`,
  questionScores: (jobId: string) => `/api/exam-imports/${encodeURIComponent(jobId)}/question-scores`,
  verify: (jobId: string) => `/api/exam-imports/${encodeURIComponent(jobId)}/verify`,
  reopenReview: (jobId: string) => `/api/exam-imports/${encodeURIComponent(jobId)}/reopen-review`,
  publish: (jobId: string) => `/api/exam-imports/${encodeURIComponent(jobId)}/publish`,
  grading: (assignmentId: string) => `/api/assignments/${encodeURIComponent(assignmentId)}/grading`,
  attemptGrades: (assignmentId: string, attemptId: string) =>
    `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attemptId)}/grades`,
  unpublish: (assignmentId: string) => `/api/assignments/${encodeURIComponent(assignmentId)}/unpublish`,
} as const

