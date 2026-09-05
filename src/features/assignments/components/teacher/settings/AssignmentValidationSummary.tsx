import { CheckCircleOutlined, WarningOutlined } from '@ant-design/icons'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { isAssignmentScoreDistributionValid } from '../../../utils/assignmentScoreDistribution'
import { isAssignmentQuestionValid } from '../../../utils/assignmentValidation'

export function AssignmentValidationSummary({ review }: { review: AssignmentReview }) {
  const invalidCount = review.questions.filter((question) => !isAssignmentQuestionValid(question)).length
  const errorIssueCount = review.reviewIssues.filter((issue) => issue.severity === 'ERROR').length
  const issueCount = invalidCount + errorIssueCount
  const totalScore = review.questions.reduce((sum, question) => sum + (question.score ?? 0), 0)
  const scoreValid = isAssignmentScoreDistributionValid(review.questions.map((question) => ({
    questionId: question.questionId,
    orderIndex: question.orderIndex ?? 0,
    score: question.score ?? 0,
  })))
  const invalid = issueCount > 0 || !scoreValid
  return <section className="teacher-assignment-workflow__validation-card">
    <header><h3>Tình trạng đề</h3><span className={invalid ? 'is-invalid' : 'is-valid'}>{invalid ? <WarningOutlined /> : <CheckCircleOutlined />} {!scoreValid ? 'Tổng điểm chưa đạt 10' : issueCount ? `${issueCount} vấn đề cần lưu ý` : 'Đề hợp lệ'}</span></header>
    <div className="teacher-assignment-workflow__validation-stats"><span><strong>{review.questions.length}</strong> câu hỏi</span><span><strong>{totalScore}</strong> điểm</span><span><strong>{review.reviewIssues.length}</strong> cảnh báo</span></div>
    {!scoreValid && <p className="teacher-assignment-workflow__validation-note">Quay lại chỉnh sửa và lưu phân bổ điểm đã được cân về 10 trước khi xuất bản.</p>}
  </section>
}
