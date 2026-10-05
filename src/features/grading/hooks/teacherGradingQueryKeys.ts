export const teacherGradingQueryKeys = {
  referencePreview: (attachmentId: string) =>
    ['grading', 'reference-preview', attachmentId] as const,
  reference: (assignmentId: string, questionId: string) =>
    ['grading', 'teacher-reference', assignmentId, questionId] as const,
  all: ['grading'] as const,
  rubric: (assignmentId: string, questionId?: string) =>
    ['grading', 'rubric', assignmentId, questionId ?? null] as const,
  assignment: (assignmentId: string) =>
    [...teacherGradingQueryKeys.all, 'assignment', assignmentId] as const,
  annotations: (
    assignmentId: string,
    attemptId: string,
    questionId: string,
    attachmentId: string,
  ) =>
    [
      ...teacherGradingQueryKeys.all,
      'annotations',
      assignmentId,
      attemptId,
      questionId,
      attachmentId,
    ] as const,
  docxPreview: (
    assignmentId: string,
    attemptId: string,
    questionId: string,
    attachmentId: string,
  ) =>
    [
      ...teacherGradingQueryKeys.all,
      'docx-preview',
      assignmentId,
      attemptId,
      questionId,
      attachmentId,
    ] as const,
  attachmentFile: (
    assignmentId: string,
    attemptId: string,
    questionId: string,
    attachmentId: string,
  ) =>
    [
      ...teacherGradingQueryKeys.all,
      'attachment-file',
      assignmentId,
      attemptId,
      questionId,
      attachmentId,
    ] as const,
}
