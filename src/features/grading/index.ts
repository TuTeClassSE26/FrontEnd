import { lazy } from 'react'

export { SubmissionAnnotationWorkspace } from './components/annotation/SubmissionAnnotationWorkspace'
export { AssignmentGradingContainer } from './components/teacher/AssignmentGradingContainer'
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
  TeacherGradingViewData,
} from './types/teacherGrading.types'
export const DocxSubmissionPreview = lazy(async () => {
  const module = await import('./components/docx-preview/DocxSubmissionPreview')
  return { default: module.DocxSubmissionPreview }
})
