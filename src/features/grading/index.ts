import { lazy } from 'react'

export { SubmissionAnnotationWorkspace } from './components/annotation/SubmissionAnnotationWorkspace'
export { EssayQuestionAiGradingCard, extractOverallSummary } from './components/ai-grading/EssayQuestionAiGradingCard'
export { RubricEditor, getRubricCacheKey } from './components/rubric/RubricEditor'
export type { SubmissionAttachment } from './types/submissionAnnotation.types'

export {
  generateRubricApi,
  generateRubricsBatchApi,
  getBatchJobStatusApi,
  startBatchGradeJobApi,
  saveRubricApi,
} from './api/essayGrading.api'

export { normalizeRubricPayload } from './types/essayGrading.types'
export type {
  Rubric,
  RubricMethod,
  RubricStep,
  SingleQuestionEvaluationResult,
  SubmissionEvaluationResult,
  BatchGradeJobStatus,
} from './types/essayGrading.types'

export const DocxSubmissionPreview = lazy(async () => {
  const module = await import('./components/docx-preview/DocxSubmissionPreview')
  return { default: module.DocxSubmissionPreview }
})


