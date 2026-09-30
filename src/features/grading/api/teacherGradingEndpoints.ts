export const teacherGradingEndpoints = {
  grading: (assignmentId: string) => `/api/assignments/${encodeURIComponent(assignmentId)}/grading`,
  evaluateQuestionAi: (attemptId: string, questionId: string) =>
    `/api/teacher/grading/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/evaluate-ai`,
  evaluateAttemptAi: (attemptId: string) =>
    `/api/teacher/grading/attempts/${encodeURIComponent(attemptId)}/evaluate-all-ai`,
  batchGradeAi: (assignmentId: string) =>
    `/api/teacher/grading/assignments/${encodeURIComponent(assignmentId)}/batch-grade-ai`,
  confirmQuestion: (attemptId: string, questionId: string) =>
    `/api/teacher/grading/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/confirm`,
  finalizeAttempt: (attemptId: string) =>
    `/api/teacher/grading/attempts/${encodeURIComponent(attemptId)}/finalize`,
  attemptGrades: (assignmentId: string, attemptId: string) =>
    `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attemptId)}/grades`,
  annotations: (assignmentId: string, attemptId: string, questionId: string, attachmentId: string) =>
    `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/attachments/${encodeURIComponent(attachmentId)}/annotations`,
  docxPreview: (assignmentId: string, attemptId: string, questionId: string, attachmentId: string) =>
    `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/attachments/${encodeURIComponent(attachmentId)}/docx-preview`,
  attachmentFile: (assignmentId: string, attemptId: string, questionId: string, attachmentId: string) =>
    `/api/assignments/${encodeURIComponent(assignmentId)}/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/attachments/${encodeURIComponent(attachmentId)}/file`,
} as const
