import type { Rubric,SessionInfo } from './essayGrading.types'
import type { TeacherReferenceContext } from './teacherReference.types'
export interface RubricEditorProps {
  assignmentId?: string
  questionId?: string
  questionContent: string
  maxScore: number
  sessionInfo?: SessionInfo|null
  initialRubric?: Rubric|null
  onRubricChange?: (rubric: Rubric) => void
  onFinalAnswerChange?: (finalAnswer: string) => void
  onStartEdit?: () => void
  onGenerationStateChange?: (generating: boolean) => void
  isReadOnly?: boolean
  finalAnswerLabel?: string
  teacherReferenceContext?: TeacherReferenceContext
  prepareTeacherReferenceContext?: () => Promise<TeacherReferenceContext>
}
