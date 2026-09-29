export const teacherGradingEndpoints = {
  grading: (assignmentId: string) => `/api/assignments/${encodeURIComponent(assignmentId)}/grading`,
  attemptGrades: (assignmentId: string, attemptId: string) =>
    `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attemptId)}/grades`,
  annotations: (assignmentId: string, attemptId: string, questionId: string, attachmentId: string) =>
    `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/attachments/${encodeURIComponent(attachmentId)}/annotations`,
  docxPreview: (assignmentId: string, attemptId: string, questionId: string, attachmentId: string) =>
    `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/attachments/${encodeURIComponent(attachmentId)}/docx-preview`,
  attachmentFile: (assignmentId: string, attemptId: string, questionId: string, attachmentId: string) =>
    `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/attachments/${encodeURIComponent(attachmentId)}/file`,
} as const
