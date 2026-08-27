import { AssignmentMetadata } from '../../common/AssignmentMetadata'
import type { AssignmentReview } from '../../../types/assignmentReview.types'

export function AssignmentSettingsPanel({ review }: { review: AssignmentReview }) {
  return <AssignmentMetadata className={review.className} subjectName={review.subjectName} gradeLevel={review.gradeLevel} questionCount={review.questions.length} totalScore={review.questions.reduce((sum, item) => sum + (item.score ?? 0), 0)} />
}
