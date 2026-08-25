import { ArrowLeftOutlined, CheckCircleOutlined, LeftOutlined, RightOutlined, SendOutlined } from '@ant-design/icons'
import { Alert, Button, Popover, message } from 'antd'
import { useEffect, useMemo, useRef, useState } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import type {
  ExamImportReview as ExamImportReviewData,
  ExamImportStatus,
  ReviewQuestion,
  UpdateExamQuestionInput,
} from '../../types/examImport.types'
import { ExamPreview } from './ExamPreview'
import { ExamQuestionEditor } from './ExamQuestionEditor'

interface ExamImportReviewProps {
  review: ExamImportReviewData
  status: ExamImportStatus
  isSaving: boolean
  isVerifying: boolean
  isPublishing: boolean
  onBack: () => void
  onSave: (questionId: string, input: UpdateExamQuestionInput) => Promise<void>
  onVerify: () => Promise<void>
  onPublish: () => Promise<void>
}

const questionTypeLabel = (question: ReviewQuestion) => question.type === 'MULTIPLE_CHOICE' ? 'Trắc nghiệm' : 'Tự luận'

export function ExamImportReview({
  review,
  status,
  isSaving,
  isVerifying,
  isPublishing,
  onBack,
  onSave,
  onVerify,
  onPublish,
}: ExamImportReviewProps) {
  const firstQuestion = review.questions[0]
  const [selectedId, setSelectedId] = useState(firstQuestion?.questionId ?? '')
  const [pageNumber, setPageNumber] = useState(firstQuestion?.source.pageNumber ?? review.previewPages[0]?.pageNumber ?? 1)
  const [isDirty, setIsDirty] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [issuesOpen, setIssuesOpen] = useState(false)
  const questionStripRef = useRef<HTMLDivElement>(null)

  const selectedQuestion = useMemo(
    () => review.questions.find((question) => question.questionId === selectedId) ?? firstQuestion,
    [firstQuestion, review.questions, selectedId],
  )
  const selectedIndex = selectedQuestion ? review.questions.findIndex((question) => question.questionId === selectedQuestion.questionId) : -1

  useEffect(() => {
    const activeQuestion = questionStripRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
    activeQuestion?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }, [selectedId])

  const selectQuestion = (question: ReviewQuestion) => {
    if (question.questionId === selectedQuestion?.questionId) return true
    if (isDirty && !window.confirm('Câu hỏi hiện tại có thay đổi chưa lưu. Bạn có muốn bỏ thay đổi?')) return false
    setSelectedId(question.questionId)
    setPageNumber(question.source.pageNumber)
    setIsDirty(false)
    setSaveError(null)
    return true
  }

  const selectIssueQuestion = (questionId: string | null) => {
    if (!questionId) return
    const question = review.questions.find((item) => item.questionId === questionId)
    if (question && selectQuestion(question)) setIssuesOpen(false)
  }

  const selectAdjacentQuestion = (offset: number) => {
    const question = review.questions[selectedIndex + offset]
    if (question) selectQuestion(question)
  }

  const scrollQuestionsWithWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
    event.currentTarget.scrollLeft += event.deltaY
    event.preventDefault()
  }

  const saveQuestion = async (input: UpdateExamQuestionInput) => {
    if (!selectedQuestion) return
    setSaveError(null)
    try {
      await onSave(selectedQuestion.questionId, input)
      setIsDirty(false)
      void message.success('Đã lưu thay đổi câu hỏi.')
    } catch (error) {
      setSaveError(getApiErrorMessage(error, 'Không thể lưu thay đổi.'))
    }
  }

  const firstIssue = review.reviewIssues[0]
  const issueList = (
    <div className="teacher-exam-import__issue-list" aria-label="Tất cả điểm cần kiểm tra">
      {review.reviewIssues.map((issue) => {
        const question = review.questions.find((item) => item.questionId === issue.questionId)
        const content = <><strong>{question ? `Câu ${question.orderIndex}` : 'Lưu ý'}</strong><span>{issue.message}</span></>
        return issue.questionId
          ? <button key={issue.issueId} type="button" onClick={() => selectIssueQuestion(issue.questionId)}>{content}</button>
          : <div key={issue.issueId}>{content}</div>
      })}
    </div>
  )

  return (
    <main className="teacher-exam-import teacher-exam-import--review">
      <header className="teacher-exam-import__review-head">
        <button type="button" aria-label="Quay lại danh sách bài tập" onClick={onBack}><ArrowLeftOutlined /></button>
        <div>
          <span>KIỂM TRA ĐỀ</span>
          <h1>{review.job.examName}</h1>
          <p>{review.className} · {review.subjectName} · {review.originalFileName}</p>
        </div>
        <div className="teacher-exam-import__review-actions">
          <Button icon={<CheckCircleOutlined />} loading={isVerifying} disabled={status !== 'REVIEW_REQUIRED' || isDirty || isPublishing} onClick={() => void onVerify()}>Xác nhận đề</Button>
          <Button type="primary" icon={<SendOutlined />} loading={isPublishing} disabled={status !== 'VERIFIED' || isDirty || isVerifying} onClick={() => void onPublish()}>Xuất bản</Button>
        </div>
      </header>

      {firstIssue && (
        <Alert
          className="teacher-exam-import__issues"
          type="warning"
          showIcon
          message={
            <div className="teacher-exam-import__issue-summary">
              <strong>{review.reviewIssues.length} điểm cần kiểm tra</strong>
              <span aria-hidden="true">·</span>
              <p title={firstIssue.message}>{firstIssue.message}</p>
            </div>
          }
          action={review.reviewIssues.length > 1 ? (
            <Popover
              content={issueList}
              title="Các điểm cần kiểm tra"
              trigger="click"
              open={issuesOpen}
              onOpenChange={setIssuesOpen}
              placement="bottomRight"
            >
              <Button type="link" size="small">Xem tất cả</Button>
            </Popover>
          ) : undefined}
        />
      )}

      <div className="teacher-exam-import__review-layout">
        <ExamPreview
          pages={review.previewPages}
          pageNumber={pageNumber}
          selectedQuestion={selectedQuestion}
          previewPdfUrl={review.previewPdfUrl}
          onPageChange={setPageNumber}
        />

        <section className="teacher-exam-import__review-workspace">
          <aside className="teacher-exam-import__question-strip" aria-label="Danh sách câu hỏi">
            <header>
              <h2>Câu hỏi</h2>
              <div className="teacher-exam-import__question-navigation">
                <span>Câu {selectedIndex + 1}/{review.questions.length}</span>
                <Button size="small" aria-label="Câu trước" icon={<LeftOutlined />} disabled={selectedIndex <= 0} onClick={() => selectAdjacentQuestion(-1)} />
                <Button size="small" aria-label="Câu tiếp theo" icon={<RightOutlined />} disabled={selectedIndex < 0 || selectedIndex >= review.questions.length - 1} onClick={() => selectAdjacentQuestion(1)} />
              </div>
            </header>
            <div className="teacher-exam-import__question-list" ref={questionStripRef} role="tablist" aria-label="Chọn câu hỏi" onWheel={scrollQuestionsWithWheel}>
              {review.questions.map((question) => (
                <button
                  key={question.questionId}
                  type="button"
                  role="tab"
                  aria-selected={question.questionId === selectedQuestion?.questionId}
                  className={question.questionId === selectedQuestion?.questionId ? 'is-active' : ''}
                  onClick={() => selectQuestion(question)}
                >
                  <span>{question.orderIndex}</span>
                  <div><strong>{questionTypeLabel(question)}</strong><p>{question.content}</p></div>
                  <em>{question.score}đ</em>
                </button>
              ))}
            </div>
          </aside>

          {selectedQuestion ? (
            <section className="teacher-exam-import__question-panel">
              <header>
                <div><span>CÂU {selectedQuestion.orderIndex}</span><h2>Kiểm tra và chỉnh sửa</h2></div>
                {isDirty && <em>Chưa lưu</em>}
              </header>
              <ExamQuestionEditor
                question={selectedQuestion}
                isSaving={isSaving}
                errorMessage={saveError}
                onDirtyChange={setIsDirty}
                onSave={saveQuestion}
              />
            </section>
          ) : <div className="teacher-exam-import__empty-review">Không có câu hỏi để kiểm tra.</div>}
        </section>
      </div>
    </main>
  )
}
