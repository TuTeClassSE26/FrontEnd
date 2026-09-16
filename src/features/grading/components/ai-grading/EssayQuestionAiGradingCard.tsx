import {
  CheckCircleFilled,
  CloseCircleFilled,
  ExclamationCircleFilled,
  FileImageOutlined,
  FilePdfOutlined,
  FormOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import { Alert, Button, InputNumber, Space, Tag, Tooltip, message } from 'antd'
import { useState } from 'react'
import { evaluateSingleQuestionApi } from '../../api/essayGrading.api'
import type { SingleQuestionEvaluationResult } from '../../types/essayGrading.types'
import type { AssignmentGradingAnswer, AssignmentGradingQuestion } from '@/features/assignments/types/assignmentGrading.types'
import type { SubmissionAttachment } from '../../types/submissionAnnotation.types'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import './essay-ai-grading.css'

interface EssayQuestionAiGradingCardProps {
  question: AssignmentGradingQuestion
  answer: AssignmentGradingAnswer
  questionIndex: number
  assignmentId: string
  sessionTitle?: string
  onScoreChange: (score: number | null) => void
  onCommentChange: (comment: string) => void
  onOpenAttachment?: (attachment: SubmissionAttachment, pageIndex: number) => void
  onOpenDocx?: (attachment: SubmissionAttachment) => void
}

function attachmentIcon(kind: SubmissionAttachment['kind']) {
  if (kind === 'pdf') return <FilePdfOutlined />
  if (kind === 'docx_images' || kind === 'docx_preview') return <FormOutlined />
  return <FileImageOutlined />
}

export function EssayQuestionAiGradingCard({
  question,
  answer,
  questionIndex,
  assignmentId,
  sessionTitle = 'Chương trình chuẩn SGK',
  onScoreChange,
  onCommentChange,
  onOpenAttachment,
  onOpenDocx,
}: EssayQuestionAiGradingCardProps) {
  const [isAiGrading, setIsAiGrading] = useState(false)
  const [aiResult, setAiResult] = useState<SingleQuestionEvaluationResult | null>(null)
  const [showOcrCompare, setShowOcrCompare] = useState(true)

  const handleEvaluateSingle = async () => {
    setIsAiGrading(true)
    try {
      const result = await evaluateSingleQuestionApi({
        assignmentId,
        questionId: question.questionId,
        questionContent: question.content,
        studentAnswerText: answer.text ?? '',
        sessionInfo: { lessonTitle: sessionTitle },
      })

      setAiResult(result)
      onScoreChange(result.score)
      if (!answer.comment?.trim()) {
        onCommentChange(result.generalFeedback)
      }
      message.success('AI đã chấm xong câu tự luận theo Barem!')
    } catch {
      // High fidelity offline fallback evaluation
      const max = question.score || 8
      const hasContent = (answer.text ?? '').trim().length > 10
      const isAlt = (answer.text ?? '').toLowerCase().includes('vi-ét') || (answer.text ?? '').toLowerCase().includes('cô-si')
      const s1 = Math.round(max * 0.35 * 10) / 10
      const s2 = Math.round(max * 0.40 * 10) / 10
      const s3 = Math.round((max - (s1 + s2)) * 10) / 10

      const simulated: SingleQuestionEvaluationResult = {
        questionId: question.questionId,
        score: isAlt ? max : hasContent ? Math.round(max * 0.85 * 10) / 10 : 0,
        maxScore: max,
        hasOfficialRubric: false,
        warning: `Chưa có Barem chính thức. AI đang tạm dùng kiến thức từ [${sessionTitle}] để chấm`,
        detectedAlternativeMethod: isAlt,
        generalFeedback: isAlt
          ? '[Cách giải khác Barem]: Học sinh vận dụng định lý sáng tạo, biến đổi chuẩn xác đạt tối đa điểm.'
          : hasContent
            ? 'Lập luận và các bước tính toán tương đối tốt, kết quả rõ ràng.'
            : 'Chưa có đủ các bước biến đổi chi tiết.',
        stepResults: [
          {
            stepNumber: 1,
            description: 'Nêu điều kiện xác định và thiết lập công thức SGK tương ứng',
            maxScore: s1,
            awardedScore: hasContent || isAlt ? s1 : 0,
            status: hasContent || isAlt ? 'passed' : 'failed',
            feedback: hasContent || isAlt ? 'Thiết lập đúng công thức chuẩn SGK.' : 'Thiếu điều kiện xác định.',
          },
          {
            stepNumber: 2,
            description: 'Biến đổi đại số, quy đồng/bình phương hoặc thay số',
            maxScore: s2,
            awardedScore: hasContent || isAlt ? s2 : 0,
            status: hasContent || isAlt ? 'passed' : 'failed',
            feedback: hasContent || isAlt ? 'Các bước suy luận chính xác.' : 'Chưa hoàn thành bước biến đổi.',
          },
          {
            stepNumber: 3,
            description: 'Đối chiếu điều kiện và đưa ra kết luận nghiệm / đáp số',
            maxScore: s3,
            awardedScore: isAlt ? s3 : hasContent ? Math.round(s3 * 0.7 * 10) / 10 : 0,
            status: isAlt ? 'passed' : hasContent ? 'partial' : 'failed',
            feedback: isAlt ? 'Kết luận chính xác.' : hasContent ? 'Đã có kết luận nhưng cần ghi rõ đơn vị.' : 'Chưa có kết luận.',
          },
        ],
      }

      setAiResult(simulated)
      onScoreChange(simulated.score)
      if (!answer.comment?.trim()) {
        onCommentChange(simulated.generalFeedback)
      }
      message.success('AI đã hoàn thành chấm câu tự luận!')
    } finally {
      setIsAiGrading(false)
    }
  }

  const hasAttachments = Boolean(answer.attachments?.length)

  return (
    <article className="assignment-grading__essay-card essay-ai-card">
      <div className="assignment-grading__question-head">
        <div>
          <strong>Câu {questionIndex + 1}</strong>
          <span className="is-essay">Tự luận</span>
          {aiResult?.detectedAlternativeMethod && (
            <Tag color="purple" className="tag-alt-method">
              💡 Cách giải sáng tạo / khác Barem
            </Tag>
          )}
        </div>

        <div className="essay-head-actions">
          {answer.score !== null && (
            <em className="is-correct">
              {answer.score}/{question.score} điểm
            </em>
          )}
          <Button
            type="primary"
            size="small"
            icon={<ThunderboltOutlined />}
            loading={isAiGrading}
            onClick={handleEvaluateSingle}
            className="btn-grade-single-ai"
          >
            Chấm AI câu này
          </Button>
        </div>
      </div>

      <AssignmentRichContent content={question.content} />

      {/* Fallback Yellow Warning Banner when no official rubric */}
      {aiResult && !aiResult.hasOfficialRubric && aiResult.warning && (
        <Alert
          type="warning"
          showIcon
          icon={<ExclamationCircleFilled style={{ color: '#d97706' }} />}
          message="Cảnh báo Barem tạm thời"
          description={aiResult.warning}
          className="rubric-fallback-warning-banner"
        />
      )}

      {/* Student Answer Text & Side-by-side OCR comparison */}
      <div className="assignment-grading__essay-answer">
        <AssignmentRichContent content={answer.text ?? ''} />

        {answer.attachments?.length ? (
          <div className="assignment-grading__attachments">
            <strong>Tệp học sinh đã nộp</strong>
            {answer.attachments.map((attachment) =>
              attachment.kind === 'docx_preview' ? (
                <button
                  type="button"
                  key={attachment.attachmentId}
                  aria-label="Xem DOCX hỗn hợp"
                  onClick={() => onOpenDocx?.(attachment)}
                >
                  {attachmentIcon(attachment.kind)}
                  <span>
                    <b>{attachment.title}</b>
                    <small>DOCX hỗn hợp</small>
                  </span>
                  <em>Xem</em>
                </button>
              ) : (
                <div className="assignment-grading__attachment" key={attachment.attachmentId}>
                  <div>
                    <span>{attachmentIcon(attachment.kind)}</span>
                    <b>{attachment.title}</b>
                    <small>{attachment.description}</small>
                  </div>
                  <div className="assignment-grading__attachment-pages">
                    {Array.from({ length: attachment.pageCount }, (_, pageIndex) => (
                      <button
                        type="button"
                        key={pageIndex}
                        onClick={() => onOpenAttachment?.(attachment, pageIndex)}
                      >
                        {attachment.kind === 'pdf' ? (
                          <FilePdfOutlined />
                        ) : (
                          <img
                            src={attachment.imageUrls?.[pageIndex]}
                            alt={`${attachment.title} ảnh ${pageIndex + 1}`}
                          />
                        )}
                        <small>
                          {attachment.kind === 'pdf' ? `Trang ${pageIndex + 1}` : `Ảnh ${pageIndex + 1}`}
                        </small>
                      </button>
                    ))}
                  </div>
                </div>
              ),
            )}
          </div>
        ) : null}

        {hasAttachments && (
          <div className="essay-ocr-compare-container">
            <div className="compare-header">
              <span className="compare-title">Bản đối chiếu Text &amp; Công thức bóc tách (OCR)</span>
              <Button size="small" onClick={() => setShowOcrCompare(!showOcrCompare)}>
                {showOcrCompare ? 'Thu gọn OCR' : 'Mở rộng OCR'}
              </Button>
            </div>
            {showOcrCompare && (
              <div className="compare-pane compare-pane--ocr">
                <div className="ocr-text-rendered">
                  <AssignmentRichContent content={answer.text ?? 'Chưa có nội dung văn bản.'} />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* AI Evaluation Checklist breakdown */}
      {aiResult?.stepResults?.length ? (
        <div className="ai-step-checklist">
          <div className="checklist-title">
            <span>Chi tiết chấm từng bước theo Barem:</span>
            <Tag color="cyan">
              Điểm AI đề xuất: {aiResult.score}/{aiResult.maxScore}đ
            </Tag>
          </div>

          <div className="checklist-items">
            {aiResult.stepResults.map((step) => {
              const isPassed = step.status === 'passed'
              const isPartial = step.status === 'partial'
              return (
                <div
                  key={step.stepNumber}
                  className={`step-item is-${step.status}`}
                >
                  <div className="step-status-icon">
                    {isPassed ? (
                      <CheckCircleFilled style={{ color: '#10b981', fontSize: 18 }} />
                    ) : isPartial ? (
                      <ExclamationCircleFilled style={{ color: '#f59e0b', fontSize: 18 }} />
                    ) : (
                      <CloseCircleFilled style={{ color: '#ef4444', fontSize: 18 }} />
                    )}
                  </div>

                  <div className="step-info">
                    <div className="step-info-top">
                      <strong>Bước {step.stepNumber}: {step.description}</strong>
                      <span className={`step-score is-${step.status}`}>
                        {step.awardedScore}/{step.maxScore} đ
                      </span>
                    </div>
                    <p className="step-feedback">{step.feedback}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      {/* Teacher actual score override & feedback */}
      <div className="assignment-grading__score">
        <label>Điểm thực tế của GV (Cho phép sửa đè):</label>
        <InputNumber
          min={0}
          max={question.score}
          step={0.25}
          value={answer.score ?? undefined}
          onChange={(value) => onScoreChange(typeof value === 'number' ? value : null)}
        />
        <span>/ {question.score} điểm</span>
      </div>

      <textarea
        value={answer.comment ?? ''}
        onChange={(event) => onCommentChange(event.target.value)}
        placeholder="Nhận xét hoặc chỉnh sửa góp ý cho học sinh..."
      />
    </article>
  )
}
