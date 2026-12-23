/** Public rubric workflow contract for assignment editors. */
export { useGenerateRubricsBatch } from './hooks/useGenerateRubricsBatch'
export { RubricConfirmBody } from './components/rubric/RubricAnswerConfirmModal'
export { RubricDialog } from './components/rubric/RubricDialog'
export {
  getRubricReferenceDraft,
  setRubricReferenceDraft,
} from './services/rubricReferenceDrafts'
export {
  hasLocalRubricReference,
  persistRubricTeacherReference,
  prepareRubricTeacherReference,
} from './services/rubricTeacherReference'
export type { TeacherReferenceContext } from './types/teacherReference.types'
export { normalizeRubricPayload } from './utils/normalizeRubricPayload'
export { answerText } from './utils/rubricEditor'
