import {
  CheckCircleFilled,
  CloseCircleFilled,
  DownOutlined,
  ExclamationCircleFilled,
  FilePdfOutlined,
  FormOutlined,
  UpOutlined,
} from '@ant-design/icons'
import { Button, Input, InputNumber, Spin, Tag, Tooltip, message, Timeline } from 'antd'
import { useState } from 'react'
import type { SingleQuestionEvaluationResult, StepEvaluationResult } from '../../types/essayGrading.types'
import type { AssignmentGradingAnswer, AssignmentGradingQuestion } from '@/features/assignments/types/assignmentGrading.types'
import type { SubmissionAttachment } from '../../types/submissionAnnotation.types'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { evaluateSingleQuestionApi } from '../../api/essayGrading.api'
import { teacherGradingApi } from '../../api/teacherGrading.api'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import './essay-ai-grading.css'

interface EssayQuestionAiGradingCardProps {
  question: AssignmentGradingQuestion
  answer: AssignmentGradingAnswer
  questionIndex: number
  attemptId?: string
  assignmentId?: string
  sessionTitle?: string
  aiResult?: SingleQuestionEvaluationResult | null
  onScoreChange: (score: number | null) => void
  onCommentChange: (comment: string) => void
  onAnswerChange?: (changes: Partial<AssignmentGradingAnswer>) => void
  onOpenAttachment?: (attachment: SubmissionAttachment, pageIndex: number) => void
  onOpenDocx?: (attachment: SubmissionAttachment) => void
  onAiGradeSingle?: (questionId: string) => void | Promise<void>
  isAiGradingSingle?: boolean
}

export function extractOverallSummary(feedback: string): string {
  if (!feedback) return ''

  const trimmed = feedback.trim()
  const parts = trimmed.split(/(?:\r?\n|\s+)(?:[•\-*]\s*)?(?:Bước|Step)\s*\d+[:.]/i)

  if (parts.length > 1 && parts[0].trim()) {
    return parts[0].trim()
  }

  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const nonStepLines = lines.filter((l) => !/^(?:[•\-*]\s*)?(?:bước|step)\s*\d+[:.]/i.test(l))

  if (nonStepLines.length > 0) {
    return nonStepLines.join(' ').trim()
  }

  return trimmed
}

function formatAiPoint(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return Number(value.toFixed(2)).toString()
}

function inferStepMaxScore(totalScore: number, stepCount: number, stepIndex: number): number {
  if (!Number.isFinite(totalScore) || totalScore <= 0 || stepCount <= 0) return 0
  const base = Math.floor((totalScore / stepCount) * 100) / 100
  if (stepIndex < stepCount - 1) return base
  return Math.round((totalScore - base * (stepCount - 1)) * 100) / 100
}

function normalizeAiResult(
  source: any,
  defaultMaxScore: number
): SingleQuestionEvaluationResult | null {
  if (!source) return null

  let parsed: any = source
  while (typeof parsed === 'string') {
    try {
      const next = JSON.parse(parsed)
      if (typeof next === 'string' && next === parsed) break
      parsed = next
    } catch {
      break
    }
  }

  if (!parsed || typeof parsed !== 'object') return null

  let targetObj = parsed
  if (!Array.isArray(parsed.stepResults) && !Array.isArray(parsed.step_results) && !Array.isArray(parsed.StepResults) && !Array.isArray(parsed.stepEvaluations) && !Array.isArray(parsed.StepEvaluations) && !Array.isArray(parsed.steps) && !Array.isArray(parsed.Steps)) {
    if (parsed.data && typeof parsed.data === 'object') {
      targetObj = parsed.data
    } else if (parsed.result && typeof parsed.result === 'object') {
      targetObj = parsed.result
    } else if (parsed.aiResult && typeof parsed.aiResult === 'object') {
      targetObj = parsed.aiResult
    }
  }

  const rawSteps = Array.isArray(targetObj)
    ? targetObj
    : Array.isArray(targetObj.stepResults)
    ? targetObj.stepResults
    : Array.isArray(targetObj.stepEvaluations)
    ? targetObj.stepEvaluations
    : Array.isArray(targetObj.StepResults)
    ? targetObj.StepResults
    : Array.isArray(targetObj.step_results)
    ? targetObj.step_results
    : Array.isArray(targetObj.stepEvaluations)
    ? targetObj.stepEvaluations
    : Array.isArray(targetObj.StepEvaluations)
    ? targetObj.StepEvaluations
    : Array.isArray(targetObj.step_evaluations)
    ? targetObj.step_evaluations
    : Array.isArray(targetObj.steps)
    ? targetObj.steps
    : Array.isArray(targetObj.Steps)
    ? targetObj.Steps
    : Array.isArray(targetObj.evaluationSteps)
    ? targetObj.evaluationSteps
    : Array.isArray(targetObj.EvaluationSteps)
    ? targetObj.EvaluationSteps
    : Array.isArray(targetObj.evaluation_steps)
    ? targetObj.evaluation_steps
    : Array.isArray(targetObj.details)
    ? targetObj.details
    : Array.isArray(targetObj.Details)
    ? targetObj.Details
    : Array.isArray(targetObj.rubricSteps)
    ? targetObj.rubricSteps
    : Array.isArray(targetObj.RubricSteps)
    ? targetObj.RubricSteps
    : Array.isArray(targetObj.rubric_steps)
    ? targetObj.rubric_steps
    : Array.isArray(targetObj.items)
    ? targetObj.items
    : Array.isArray(targetObj.Items)
    ? targetObj.Items
    : []

  const rawGenFeedback =
    targetObj.generalFeedback ??
    targetObj.GeneralFeedback ??
    targetObj.general_feedback ??
    targetObj.feedback ??
    targetObj.Feedback ??
    targetObj.comment ??
    targetObj.Comment ??
    targetObj.summary ??
    targetObj.Summary ??
    parsed.generalFeedback ??
    parsed.GeneralFeedback ??
    parsed.general_feedback ??
    parsed.feedback ??
    parsed.Feedback ??
    ''

  if (rawSteps.length === 0 && !rawGenFeedback) {
    return null
  }

  const stepResults: StepEvaluationResult[] = rawSteps.map((s: any, idx: number) => {
    if (typeof s === 'string') {
      return {
        stepNumber: idx + 1,
        description: s,
        maxScore: 0,
        awardedScore: 0,
        status: 'failed',
        consequentialError: false,
        isFirstMeaningfulError: false,
        feedback: '',
      }
    }

    const explicitMaxScore =
      typeof s.maxScore === 'number' ? s.maxScore
      : typeof s.MaxScore === 'number' ? s.MaxScore
      : typeof s.max_score === 'number' ? s.max_score
      : typeof s.maxPossibleScore === 'number' ? s.maxPossibleScore
      : typeof s.maxPoints === 'number' ? s.maxPoints
      : typeof s.MaxPoints === 'number' ? s.MaxPoints
      : null
    const resultMaxScore =
      typeof targetObj.maxPossibleScore === 'number' ? targetObj.maxPossibleScore
      : typeof targetObj.MaxPossibleScore === 'number' ? targetObj.MaxPossibleScore
      : typeof targetObj.maxScore === 'number' ? targetObj.maxScore
      : typeof targetObj.MaxScore === 'number' ? targetObj.MaxScore
      : defaultMaxScore
    const inferredMaxScore = inferStepMaxScore(resultMaxScore, rawSteps.length, idx)
    const maxScore = explicitMaxScore ?? inferredMaxScore
    const deduction =
      typeof s.deduction === 'number' ? s.deduction
      : typeof s.Deduction === 'number' ? s.Deduction
      : null

    let awardedScore: number | null = null
    if (typeof s.awardedScore === 'number') awardedScore = s.awardedScore
    else if (typeof s.AwardedScore === 'number') awardedScore = s.AwardedScore
    else if (typeof s.awarded_score === 'number') awardedScore = s.awarded_score
    else if (typeof s.earnedScore === 'number') awardedScore = s.earnedScore
    else if (typeof s.EarnedScore === 'number') awardedScore = s.EarnedScore
    else if (typeof s.score === 'number') awardedScore = s.score
    else if (typeof s.Score === 'number') awardedScore = s.Score
    else if (deduction != null) awardedScore = deduction
    else awardedScore = null

    const rawStatus = String(
      s.status ?? s.Status ?? s.gradingStatus ?? s.GradingStatus ?? s.state ?? s.State ?? ''
    ).toUpperCase()

    let status: 'passed' | 'partial' | 'failed' = 'failed'
    if (
      rawStatus === 'PASSED' ||
      rawStatus === 'CORRECT' ||
      rawStatus === 'SUCCESS' ||
      rawStatus === 'TRUE' ||
      (maxScore > 0 && (awardedScore ?? 0) >= maxScore)
    ) {
      status = 'passed'
    } else if (
      rawStatus === 'PARTIAL' ||
      rawStatus === 'CALCULATION_ERROR' ||
      rawStatus === 'PARTIAL_CORRECT' ||
      (awardedScore ?? 0) > 0
    ) {
      status = 'partial'
    }

    const stepNumber =
      s.stepNumber ?? s.StepNumber ?? s.step_number ?? s.stepIndex ?? s.StepIndex ?? s.step_index ?? idx + 1
    const description =
      s.description ?? s.Description ?? s.stepDescription ?? s.StepDescription ?? s.step_description ?? s.content ?? s.Content ?? s.text ?? s.Text ?? s.criteria ?? s.Criteria ?? s.name ?? s.Name ?? `Bước ${idx + 1}`
    const consequentialError = Boolean(
      s.consequentialError ?? s.ConsequentialError ?? s.consequential_error ?? s.isConsequentialError ?? s.IsConsequentialError
    )
    const isFirstMeaningfulError = Boolean(
      s.isFirstMeaningfulError ?? s.IsFirstMeaningfulError ?? s.is_first_meaningful_error
    )
    const feedback = String(
      s.feedback ?? s.Feedback ?? s.comment ?? s.Comment ?? s.explanation ?? s.Explanation ?? s.reason ?? s.Reason ?? s.note ?? s.Note ?? ''
    )

    return {
      stepNumber,
      description,
      maxScore,
      awardedScore: awardedScore ?? 0,
      deduction,
      status,
      consequentialError,
      isFirstMeaningfulError,
      feedback,
    }
  })

  const score =
    typeof targetObj.suggestedScore === 'number' ? targetObj.suggestedScore
    : typeof targetObj.SuggestedScore === 'number' ? targetObj.SuggestedScore
    : typeof targetObj.score === 'number' ? targetObj.score
    : typeof targetObj.Score === 'number' ? targetObj.Score
    : typeof targetObj.totalAwardedScore === 'number' ? targetObj.totalAwardedScore
    : typeof targetObj.TotalAwardedScore === 'number' ? targetObj.TotalAwardedScore
    : typeof targetObj.total_score === 'number' ? targetObj.total_score
    : typeof targetObj.totalScore === 'number' ? targetObj.totalScore
    : typeof targetObj.TotalScore === 'number' ? targetObj.TotalScore
    : typeof parsed.score === 'number' ? parsed.score
    : typeof parsed.Score === 'number' ? parsed.Score
    : 0

  return {
    score,
    maxScore: targetObj.maxPossibleScore ?? targetObj.MaxPossibleScore ?? targetObj.maxScore ?? targetObj.MaxScore ?? targetObj.max_score ?? parsed.maxScore ?? defaultMaxScore,
    hasOfficialRubric: Boolean(targetObj.hasOfficialRubric ?? targetObj.HasOfficialRubric ?? parsed.hasOfficialRubric ?? true),
    detectedAlternativeMethod: Boolean(targetObj.detectedAlternativeMethod ?? targetObj.DetectedAlternativeMethod ?? targetObj.detected_alternative_method ?? targetObj.detectedMethodName ?? parsed.detectedAlternativeMethod),
    generalFeedback: extractOverallSummary(typeof rawGenFeedback === 'string' ? rawGenFeedback : ''),
    stepResults,
  }
}

export function EssayQuestionAiGradingCard({
  question,
  answer,
  questionIndex,
  attemptId,
  assignmentId,
  aiResult = null,
  onScoreChange,
  onCommentChange,
  onAnswerChange,
  onOpenAttachment,
  onOpenDocx,
  onAiGradeSingle,
  isAiGradingSingle = false,
}: EssayQuestionAiGradingCardProps) {
  const [loadingLocal, setLoadingLocal] = useState(false)
  const [localAiResult, setLocalAiResult] = useState<SingleQuestionEvaluationResult | null>(null)
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false)
  const [isStudentAnswerExpanded, setIsStudentAnswerExpanded] = useState(false)

  const handleSingleGrade = async () => {
    const answerText = answer.text?.trim() || ''
    const firstAttachment = answer.attachments?.[0]
    let imageUrl: string | undefined = undefined
    if (firstAttachment) {
      if (firstAttachment.kind === 'images' && firstAttachment.imageUrls?.length) {
        imageUrl = firstAttachment.imageUrls[0]
      } else if (firstAttachment.kind === 'pdf' && firstAttachment.pdfUrl) {
        imageUrl = firstAttachment.pdfUrl
      }
    }

    const hasAttachments = Boolean(answer.attachments && answer.attachments.length > 0)

    if (!answerText && !hasAttachments) {
      message.warning(`Học sinh chưa nộp bài làm (văn bản hoặc tệp đính kèm) cho Câu ${questionIndex + 1}. Không thể chấm tự động.`)
      return
    }

    if (onAiGradeSingle) {
      await onAiGradeSingle(question.questionId)
      setIsDetailsExpanded(true)
      return
    }

    setLoadingLocal(true)
    const hide = message.loading(`AI đang trích xuất & chấm bài làm cho Câu ${questionIndex + 1}...`, 0)
    try {
      const result = attemptId
        ? await teacherGradingApi.evaluateQuestionAi(attemptId, question.questionId)
        : await evaluateSingleQuestionApi({
            assignmentId,
            questionId: question.questionId,
            questionContent: question.content,
            studentAnswerText: answerText || undefined,
            imageUrl: imageUrl || undefined,
            maxScore: question.score,
          })
      hide()
      setLoadingLocal(false)

      const awardedScore =
        typeof (result as any).suggestedScore === 'number'
          ? (result as any).suggestedScore
          : typeof (result as any).score === 'number'
            ? (result as any).score
            : ((result as any).totalAwardedScore ?? 0)
      const rawFeedback =
        (result as any).generalFeedback?.trim?.() ||
        (result as any).teacherReviewReasons?.join?.('\n') ||
        `AI Phản hồi: Đã hoàn tất chấm bài (Đạt ${awardedScore}/${question.score}đ)`
      const summaryText = extractOverallSummary(rawFeedback)
      const feedbackJson = JSON.stringify({
        ...result,
        score: awardedScore,
        maxScore: (result as any).maxScore ?? (result as any).maxPossibleScore ?? question.score,
        hasOfficialRubric: (result as any).hasOfficialRubric ?? true,
        detectedAlternativeMethod: Boolean((result as any).detectedAlternativeMethod ?? (result as any).detectedMethodName),
        generalFeedback: summaryText,
        stepResults: (result as any).stepResults ?? (result as any).stepEvaluations,
      })
      const normalizedDisplayResult = normalizeAiResult(feedbackJson, question.score)

      setLocalAiResult(normalizedDisplayResult)
      setIsDetailsExpanded(true)

      if (onAnswerChange) {
        onAnswerChange({
          score: awardedScore,
          comment: summaryText,
          aiSuggestedScore: awardedScore,
          gradingStatus: 'AI_SUGGESTED',
          aiFeedbackJson: feedbackJson,
          aiResult: normalizedDisplayResult,
        })
      } else {
        onScoreChange(awardedScore)
        onCommentChange(summaryText)
      }

      message.success(`Đã chấm xong Câu ${questionIndex + 1} bằng AI!`)
    } catch (err) {
      hide()
      setLoadingLocal(false)
      message.error(getApiErrorMessage(err, `Lỗi khi chấm tự động bằng AI cho Câu ${questionIndex + 1}`))
    }
  }

  const effectiveAiResult =
    normalizeAiResult(localAiResult, question.score) ??
    normalizeAiResult(aiResult, question.score) ??
    normalizeAiResult(answer.aiResult, question.score) ??
    normalizeAiResult(answer.aiFeedbackJson, question.score)

  const isLoading = isAiGradingSingle || loadingLocal
  const hasAnswerContent = Boolean(answer.text?.trim() || answer.attachments?.length)
  const passedStepsCount = effectiveAiResult?.stepResults?.filter(
    (s) => s.status === 'passed' || s.status === 'CORRECT' || (s.maxScore > 0 && s.awardedScore >= s.maxScore),
  ).length ?? 0

  return (
    <Spin spinning={isLoading} tip={`AI đang trích xuất & chấm Câu ${questionIndex + 1}...`}>
      <article className="assignment-grading__essay-card essay-ai-card">
      <div className="assignment-grading__question-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <strong>Câu {questionIndex + 1}</strong>
          <span className="is-essay">Tự luận</span>
        </div>

        <div className="essay-head-actions" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Tooltip title={hasAnswerContent ? 'Tự động chấm bài theo Barem' : 'Tự động trích xuất & chấm bài làm cho câu này'}>
            <Button
              size="small"
              loading={isLoading}
              onClick={handleSingleGrade}
              className="btn-ai-single-grade"
            >
              Chấm tự động
            </Button>
          </Tooltip>

          {answer.score !== null && (
            <em className="is-correct">
              {answer.score}/{question.score} điểm
            </em>
          )}
        </div>
      </div>

      <AssignmentRichContent content={question.content} />

      {/* Student Answer Dropdown */}
      <div className="ai-step-checklist" style={{ marginTop: 24, border: '1px solid #e2e8f0', background: '#ffffff' }}>
        <button
          type="button"
          className="checklist-title-toggle is-student-answer"
          onClick={() => setIsStudentAnswerExpanded((prev) => !prev)}
          aria-expanded={isStudentAnswerExpanded}
        >
          <div className="checklist-title-left">
            {isStudentAnswerExpanded ? <UpOutlined style={{ fontSize: 12, color: '#64748b' }} /> : <DownOutlined style={{ fontSize: 12, color: '#64748b' }} />}
            <strong style={{ color: '#0f172a' }}>Bài làm của học sinh</strong>
            {answer.attachments?.length ? (
              <Tag color="blue" style={{ marginLeft: 8, fontSize: 11, border: 'none', background: '#e0f2fe', color: '#0369a1' }}>
                📎 {answer.attachments.length} tệp đính kèm
              </Tag>
            ) : null}
          </div>
          <span className="checklist-toggle-hint">
            {isStudentAnswerExpanded ? 'Thu gọn ▲' : 'Xem chi tiết ▼'}
          </span>
        </button>

        {isStudentAnswerExpanded && (
          <div className="checklist-items" style={{ padding: '16px 14px', borderTop: '1px solid #e2e8f0', background: '#ffffff' }}>
            <div className="assignment-grading__essay-answer" style={{ margin: 0, padding: 0, border: 'none', background: 'transparent' }}>
              {answer.text?.trim() ? (
                <AssignmentRichContent content={answer.text} />
              ) : (
                <em style={{ color: '#94a3b8', fontSize: 13 }}>(Học sinh chưa nhập văn bản bài làm)</em>
              )}

              {answer.attachments?.length ? (
                <div className="assignment-grading__attachments" style={{ marginTop: 20 }}>
                  <strong style={{ color: '#334155', fontSize: 13 }}>Tệp đính kèm:</strong>
                  <div className="assignment-grading__attachment-row" style={{ marginTop: 8 }}>
                    {answer.attachments.map((attachment) =>
                      attachment.kind === 'docx_preview' ? (
                        <button
                          type="button"
                          key={attachment.attachmentId}
                          className="assignment-grading__attachment is-docx"
                          aria-label={`Xem ${attachment.title}`}
                          onClick={() => onOpenDocx?.(attachment)}
                        >
                          <span className="assignment-grading__attachment-thumb is-docx-badge" aria-hidden>
                            <FormOutlined />
                          </span>
                          <b title={attachment.title}>{attachment.title}</b>
                          <small>DOCX hỗn hợp</small>
                        </button>
                      ) : (
                        <div className="assignment-grading__attachment-group" key={attachment.attachmentId}>
                          <b title={attachment.title}>{attachment.title}</b>
                          <div className="assignment-grading__attachment-pages">
                            {Array.from({ length: attachment.pageCount || 1 }, (_, pageIndex) => (
                              <button
                                type="button"
                                key={pageIndex}
                                className={`assignment-grading__attachment is-${attachment.kind === 'pdf' ? 'pdf' : 'image'}`}
                                aria-label={
                                  attachment.kind === 'pdf'
                                    ? pageIndex === 0 ? `Xem ${attachment.title}` : `Xem ${attachment.title} Trang ${pageIndex + 1}`
                                    : `Xem ${attachment.title} Ảnh ${pageIndex + 1}`
                                }
                                onClick={() => onOpenAttachment?.(attachment, pageIndex)}
                              >
                                <span className="assignment-grading__attachment-thumb" aria-hidden>
                                  {attachment.kind === 'pdf' ? <FilePdfOutlined /> : <img src={attachment.imageUrls?.[pageIndex]} alt="" />}
                                </span>
                                <small>{attachment.kind === 'pdf' ? `Trang ${pageIndex + 1}` : `Ảnh ${pageIndex + 1}`}</small>
                              </button>
                            ))}
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>

      {/* AI Evaluation Checklist breakdown (Collapsible Dropdown) */}
      {effectiveAiResult?.stepResults?.length ? (
        <div className="ai-step-checklist">
          <button
            type="button"
            className="checklist-title-toggle is-ai-grading"
            onClick={() => setIsDetailsExpanded((prev) => !prev)}
            aria-expanded={isDetailsExpanded}
          >
            <div className="checklist-title-left">
              {isDetailsExpanded ? <UpOutlined style={{ fontSize: 12 }} /> : <DownOutlined style={{ fontSize: 12 }} />}
              <strong>Chi tiết</strong>
              <Tag color="cyan" style={{ marginLeft: 6, fontSize: 11, lineHeight: '18px' }}>
                {passedStepsCount}/{effectiveAiResult.stepResults.length} bước đạt
              </Tag>
              {effectiveAiResult.detectedAlternativeMethod && (
                <Tag color="purple" className="tag-alt-method" style={{ marginLeft: 0, fontSize: 11, lineHeight: '18px' }}>
                  Cách giải sáng tạo / khác Barem
                </Tag>
              )}
            </div>
            <span className="checklist-toggle-hint">
              {isDetailsExpanded ? 'Thu gọn ▲' : 'Xem chi tiết Barem ▼'}
            </span>
          </button>

          {isDetailsExpanded && (
            <div className="checklist-items" style={{ marginTop: 20 }}>
              <Timeline
                items={effectiveAiResult.stepResults.map((step: StepEvaluationResult, idx: number) => {
                  const isPassed = step.status === 'passed' || step.status === 'CORRECT' || (typeof step.awardedScore === 'number' && step.maxScore > 0 && step.awardedScore >= step.maxScore)
                  const isPartial = !isPassed && (step.status === 'partial' || step.status === 'CALCULATION_ERROR' || (typeof step.awardedScore === 'number' && step.awardedScore > 0))
                  const stepNum = typeof step.stepNumber === 'number' && step.stepNumber > 0 ? step.stepNumber : idx + 1
                  const displayStatusClass = isPassed ? 'passed' : isPartial ? 'partial' : 'failed'

                  return {
                    dot: isPassed ? (
                      <CheckCircleFilled style={{ color: '#10b981', fontSize: 16 }} />
                    ) : isPartial ? (
                      <ExclamationCircleFilled style={{ color: '#f59e0b', fontSize: 16 }} />
                    ) : (
                      <CloseCircleFilled style={{ color: '#ef4444', fontSize: 16 }} />
                    ),
                    children: (
                      <div className="step-info" style={{ paddingBottom: 12 }}>
                      <div className="step-info-top" style={{ alignItems: 'flex-start' }}>
                        <div style={{ flex: 1, marginRight: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                            <span style={{ whiteSpace: 'nowrap', fontWeight: 500, color: '#64748b', fontSize: 13 }}>Bước {stepNum}:</span>
                            <div className="ai-step-rich-text" style={{ flex: 1, minWidth: 0 }}>
                              <AssignmentRichContent content={step.description} />
                            </div>
                          </div>
                          {step.consequentialError && (
                            <Tag color="orange" style={{ alignSelf: 'flex-start', margin: 0, fontSize: 10, lineHeight: '16px', fontWeight: 600 }}>
                              ⚠️ Lỗi dây chuyền
                            </Tag>
                          )}
                        </div>
                        {step.maxScore > 0 ? (
                          <span className={`step-score is-${displayStatusClass}`} style={{ marginTop: 2 }}>
                            {formatAiPoint(step.awardedScore)}/{formatAiPoint(step.maxScore)} đ
                          </span>
                        ) : typeof step.awardedScore === 'number' && step.awardedScore > 0 ? (
                          <span className={`step-score is-${displayStatusClass}`} style={{ marginTop: 2 }}>
                            {formatAiPoint(step.awardedScore)} đ
                          </span>
                        ) : null}
                      </div>
                      {step.feedback && (
                        <div className="step-feedback ai-step-rich-text">
                          <AssignmentRichContent content={step.feedback} />
                        </div>
                      )}
                      </div>
                    )
                  }
                })}
              />
            </div>
          )}
        </div>
      ) : null}

      {/* Teacher actual score override & feedback */}
      <div className="assignment-grading__score">
        <label>Điểm</label>
        <InputNumber
          style={{ borderRadius: 8 }}
          min={0}
          max={question.score}
          step={0.25}
          value={answer.score ?? undefined}
          onChange={(value) => onScoreChange(typeof value === 'number' ? value : null)}
        />
        <span>/ {question.score} điểm</span>
      </div>

      <Input.TextArea
        style={{ borderRadius: 8 }}
        autoSize={{ minRows: 2, maxRows: 12 }}
        value={answer.comment ?? ''}
        onChange={(event) => onCommentChange(event.target.value)}
        placeholder="Nhận xét hoặc chỉnh sửa góp ý cho học sinh..."
        className="essay-grading-comment-input"
      />
    </article>
    </Spin>
  )
}
