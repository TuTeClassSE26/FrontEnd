import { lazy } from 'react'

export { evaluateSingleQuestionApi,generateRubricApi,generateRubricsBatchApi,getBatchJobStatusApi,startBatchGradeJobApi } from './api/essayGrading.api'
export { EssayQuestionAiGradingCard,extractOverallSummary } from './components/ai-grading/EssayQuestionAiGradingCard'
export { SubmissionAnnotationWorkspace } from './components/annotation/SubmissionAnnotationWorkspace'
export { getRubricCacheKey,RubricEditor } from './components/rubric/RubricEditor'
export { AssignmentGradingContainer } from './components/teacher/AssignmentGradingContainer'

export { markRubricReconciled } from './services/rubricProvenance'
export { normalizeRubricPayload } from './types/essayGrading.types'
export type { Rubric,SingleQuestionEvaluationResult } from './types/essayGrading.types'
export type { SubmissionAttachment } from './types/submissionAnnotation.types'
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
TeacherGradingViewData
} from './types/teacherGrading.types'

export const DocxSubmissionPreview = lazy(async () => {
  const module = await import('./components/docx-preview/DocxSubmissionPreview')
  return { default: module.DocxSubmissionPreview }
})
