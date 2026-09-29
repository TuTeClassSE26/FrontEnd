import { lazy } from 'react'

export { SubmissionAnnotationWorkspace } from './components/annotation/SubmissionAnnotationWorkspace'
export { AssignmentGradingContainer } from './components/teacher/AssignmentGradingContainer'
export { RubricEditor, getRubricCacheKey } from './components/rubric/RubricEditor'
export { EssayQuestionAiGradingCard, extractOverallSummary } from './components/ai-grading/EssayQuestionAiGradingCard'
export { generateRubricApi, generateRubricsBatchApi, getBatchJobStatusApi, startBatchGradeJobApi, evaluateSingleQuestionApi } from './api/essayGrading.api'

export type { SubmissionAttachment } from './types/submissionAnnotation.types'
export type { Rubric, SingleQuestionEvaluationResult } from './types/essayGrading.types'
export { normalizeRubricPayload } from './types/essayGrading.types'
export type {
  AssignmentGradingAnswer,
  AssignmentGradingMockData,
  AssignmentGradingQuestion,
  AssignmentGradingStudent,
  AssignmentGradingStudentStatus,
  SaveTeacherAttemptGradesRequest,
  TeacherAssignmentGradingResponse,
  TeacherAttemptGradeResultResponse,
  TeacherGradingAnswerResponse,
  TeacherGradingAttachmentResponse,
  TeacherGradingOptionResponse,
  TeacherGradingQuestionResponse,
  TeacherGradingStudentResponse,
  TeacherGradingViewData,
} from './types/teacherGrading.types'

export const DocxSubmissionPreview = lazy(async () => {
  const module = await import('./components/docx-preview/DocxSubmissionPreview')
  return { default: module.DocxSubmissionPreview }
})
