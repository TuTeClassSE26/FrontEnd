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
  /** Assignment authoring: changes autosave with the question, so no Chốt button and barem can be cleared. */
  autosave?: boolean
  /** Hides the editor's own Chốt button when a parent dialog locks rubrics from a single footer action. */
  hideLockAction?: boolean
  onGenerationStateChange?: (generating: boolean) => void
  isReadOnly?: boolean
  finalAnswerLabel?: string
  teacherReferenceContext?: TeacherReferenceContext
  prepareTeacherReferenceContext?: () => Promise<TeacherReferenceContext>
}
