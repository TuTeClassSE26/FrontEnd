import { lazy } from 'react'

export { evaluateSingleQuestionApi,generateRubricApi,generateRubricsBatchApi,getBatchJobStatusApi,startBatchGradeJobApi } from './api/essayGrading.api'
export { EssayQuestionAiGradingCard,extractOverallSummary } from './components/ai-grading/EssayQuestionAiGradingCard'
export { SubmissionAnnotationWorkspace } from './components/annotation/SubmissionAnnotationWorkspace'
export { getRubricCacheKey,RubricEditor } from './components/rubric/RubricEditor'
export { AssignmentGradingContainer } from './components/teacher/AssignmentGradingContainer'

export { markRubricReconciled } from './services/rubricProvenance'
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
export { normalizeRubricPayload } from './utils/normalizeRubricPayload'

export const DocxSubmissionPreview = lazy(async () => {
  const module = await import('./components/docx-preview/DocxSubmissionPreview')
  return { default: module.DocxSubmissionPreview }
})

export { useGenerateRubricsBatch } from './hooks/useGenerateRubricsBatch'
export { getRubricReferenceDraft,setRubricReferenceDraft } from './services/rubricReferenceDrafts'
export { prepareRubricTeacherReference } from './services/rubricTeacherReference'
export type { TeacherReferenceContext } from './types/teacherReference.types'

export { BatchAiGradingModal } from './components/teacher/BatchAiGradingModal'
export { useAssignmentBatchAi } from './hooks/useAssignmentBatchAi'
export { teacherGradingApi } from './api/teacherGrading.api'
