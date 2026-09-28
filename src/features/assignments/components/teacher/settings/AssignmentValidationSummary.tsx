import { CheckCircleOutlined, DownOutlined, WarningOutlined } from '@ant-design/icons'
import { Collapse } from 'antd'
import { useMemo, useState } from 'react'
import type { AssignmentReview, AssignmentReviewIssue } from '../../../types/assignmentReview.types'
import { getAssignmentQuestionLabel } from '../../../utils/assignmentQuestionPresentation'
import { isAssignmentScoreDistributionValid } from '../../../utils/assignmentScoreDistribution'
import { getAssignmentQuestionIssues, isAssignmentQuestionValid, listTeacherReviewIssues } from '../../../utils/assignmentValidation'

function formatPoints(value: number) {
  return (Math.round(value * 1000) / 1000).toFixed(3).replace(/\.?0+$/, '') || '0'
}

function issueLocation(issue: AssignmentReviewIssue, questionLabelById: Map<string, string>) {
  const parts: string[] = []
  if (issue.questionId) {
    parts.push(questionLabelById.get(issue.questionId) ?? 'Câu hỏi')
  }
  if (issue.pageNumber) parts.push(`Trang ${issue.pageNumber}`)
  return parts.join(' · ')
}

export function AssignmentValidationSummary({ review }: { review: AssignmentReview }) {
  const [detailsOpen, setDetailsOpen] = useState(false)
  const questionLabelById = useMemo(
    () => new Map(review.questions.map((question) => [question.questionId, getAssignmentQuestionLabel(question)])),
    [review.questions],
  )

  const invalidQuestions = useMemo(
    () => review.questions
      .filter((question) => !isAssignmentQuestionValid(question))
      .map((question) => ({
        questionId: question.questionId,
        label: getAssignmentQuestionLabel(question),
        messages: getAssignmentQuestionIssues(question),
      })),
    [review.questions],
  )

  const questionIssues = useMemo(
    () => listTeacherReviewIssues(review.reviewIssues, review.questions),
    [review.reviewIssues],
  )

  const warningCount = invalidQuestions.length + questionIssues.length
  const totalScore = review.questions.reduce((sum, question) => sum + (question.score ?? 0), 0)
  const scoreValid = isAssignmentScoreDistributionValid(review.questions.map((question) => ({
    questionId: question.questionId,
    orderIndex: question.orderIndex ?? 0,
    score: question.score ?? 0,
  })))
  const errorCount = scoreValid ? 0 : 1
  const ready = warningCount === 0 && errorCount === 0

  return (
    <section className="teacher-assignment-workflow__validation-card">
      <header>
        <h3>Tình trạng đề</h3>
        {ready && (
          <span className="is-valid"><CheckCircleOutlined /> Đề đã sẵn sàng xuất bản</span>
        )}
        {errorCount > 0 && (
          <span className="is-invalid"><WarningOutlined /> {errorCount} lỗi cần sửa</span>
        )}
        {warningCount > 0 && (
          <span className="is-warning"><WarningOutlined /> {warningCount} cảnh báo</span>
        )}
      </header>

      {!ready && (
        <Collapse
          ghost
          size="small"
          activeKey={detailsOpen ? ['notes'] : []}
          onChange={(key) => setDetailsOpen(Array.isArray(key) ? key.includes('notes') : key === 'notes')}
          className="teacher-assignment-workflow__validation-details"
          expandIcon={({ isActive }) => <DownOutlined rotate={isActive ? 180 : 0} />}
          items={[
            {
              key: 'notes',
              label: detailsOpen ? 'Ẩn chi tiết' : 'Xem chi tiết',
              children: (
                <ul className="teacher-assignment-workflow__validation-list">
                  {!scoreValid && (
                    <li>
                      <div>
                        <strong>Tổng điểm chưa đạt 10</strong>
                        <p>Hiện tại: {formatPoints(totalScore)} điểm. Quay lại chỉnh sửa và lưu phân bổ điểm trước khi xuất bản.</p>
                      </div>
                    </li>
                  )}
                  {invalidQuestions.map((question) => (
                    <li key={question.questionId}>
                      <div>
                        <strong>{question.label}</strong>
                        {question.messages.map((message) => (
                          <p key={message}>{message}</p>
                        ))}
                      </div>
                    </li>
                  ))}
                  {questionIssues.map(({ issue, message }) => {
                    const location = issueLocation(issue, questionLabelById)
                    return (
                      <li key={issue.issueId}>
                        <div>
                          {location ? <strong>{location}</strong> : null}
                          <p>{message}</p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              ),
            },
          ]}
        />
      )}
    </section>
  )
}
