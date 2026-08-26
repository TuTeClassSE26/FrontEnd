import type { AssignmentQuestion } from '../types/assignmentQuestion.types'
import type { AssignmentReview } from '../types/assignmentReview.types'

export function mapAssignmentQuestionResponse(question: AssignmentQuestion): AssignmentQuestion {
  return {
    ...question,
    selectionMode: question.type === 'MULTIPLE_CHOICE' ? question.selectionMode ?? 'SINGLE' : undefined,
  }
}

export function mapAssignmentReviewResponse(value: unknown): AssignmentReview {
  if (!value || typeof value !== 'object') throw new Error('Phản hồi review bài tập không hợp lệ.')
  const review = value as AssignmentReview
  if (!review.job || !Array.isArray(review.questions) || !Array.isArray(review.previewPages) || !Array.isArray(review.reviewIssues)) {
    throw new Error('Phản hồi review bài tập thiếu dữ liệu bắt buộc.')
  }
  return {
    ...review,
    questions: review.questions.map(mapAssignmentQuestionResponse),
  }
}
