import { CheckCircleOutlined, ExclamationCircleOutlined, WarningOutlined } from '@ant-design/icons'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { isAssignmentQuestionValid } from '../../../utils/assignmentValidation'

export function AssignmentValidationSummary({ review }: { review: AssignmentReview }) {
  const invalidCount = review.questions.filter((question) => !isAssignmentQuestionValid(question)).length
  const errorIssueCount = review.reviewIssues.filter((issue) => issue.severity === 'ERROR').length
  const blockingCount = invalidCount + errorIssueCount
  const totalScore = review.questions.reduce((sum, question) => sum + (question.score ?? 0), 0)
  return <section className="teacher-assignment-workflow__validation-card">
    <header><h3>Tình trạng đề</h3><span className={blockingCount ? 'is-invalid' : 'is-valid'}>{blockingCount ? <WarningOutlined /> : <CheckCircleOutlined />} {blockingCount ? `${blockingCount} lỗi cần xử lý` : 'Đề hợp lệ'}</span></header>
    <div className="teacher-assignment-workflow__validation-stats"><span><strong>{review.questions.length}</strong> câu hỏi</span><span><strong>{totalScore}</strong> điểm</span><span><strong>{review.reviewIssues.length}</strong> cảnh báo</span></div>
    {review.reviewIssues.length > 0 && <ul>{review.reviewIssues.map((issue) => <li key={issue.issueId}><ExclamationCircleOutlined /> {issue.message}</li>)}</ul>}
  </section>
}
