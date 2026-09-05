export const assignmentEndpoints = {
  teacherList: '/api/assignments',
  imports: '/api/exam-imports',
  teacherImportDrafts: '/api/exam-imports',
  importJob: (jobId: string) => `/api/exam-imports/${encodeURIComponent(jobId)}`,
  review: (jobId: string) => `/api/exam-imports/${encodeURIComponent(jobId)}/review`,
  question: (jobId: string, questionId: string) =>
    `/api/exam-imports/${encodeURIComponent(jobId)}/questions/${encodeURIComponent(questionId)}`,
  verify: (jobId: string) => `/api/exam-imports/${encodeURIComponent(jobId)}/verify`,
  publish: (jobId: string) => `/api/exam-imports/${encodeURIComponent(jobId)}/publish`,
} as const

