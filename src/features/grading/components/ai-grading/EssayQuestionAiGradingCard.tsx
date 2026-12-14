import { QueryBoundary } from '@/shared/components/QueryBoundary'
import {
  CheckCircleFilled,
  CloseCircleFilled,
  DownOutlined,
  ExclamationCircleFilled,
  FilePdfOutlined,
  FormOutlined,
  ThunderboltOutlined,
  UpOutlined,
} from '@ant-design/icons'
import { Button, Checkbox, Input, InputNumber, Popover, Select, Spin, Tag, Timeline, Tooltip } from 'antd'
import { useMemo } from 'react'
import { useEssayAiGrading } from '../../hooks/useEssayAiGrading'
import type { StepErrorResult, StepEvaluationResult } from '../../types/essayGrading.types'
import { categoryForCode, codesForCategory, MATH_ERROR_CATEGORIES, type TeacherErrorAction } from '../../constants/mathErrorTaxonomy'
import { buildConfirmAiFeedbackJson, type LocalErrorEdit } from '../../utils/essayErrorFeedbackJson'

import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { StemVisualFigure } from '@/shared/components/question-content/StemVisualFigure'



import { prepareAiFeedbackMarkdown } from '../../utils/prepareAiFeedbackMarkdown'
import './essay-ai-grading.css'

import { formatAiPoint, normalizeAiResult } from '../../services/normalizeAiResult'
import type { EssayQuestionAiGradingCardProps } from '../../types/essayAiCard.types'

export { extractOverallSummary, normalizeAiResult } from '../../services/normalizeAiResult'

function previewStatus(error: StepErrorResult, edit?: LocalErrorEdit): string {
  if (edit?.teacherAction === 'reject') return 'REJECTED'
  if (edit?.teacherAction === 'correct') return 'TEACHER_CORRECTED'
  if (error.verificationStatus === 'TEACHER_VERIFIED' || error.verificationStatus === 'TEACHER_CORRECTED') {
    return error.verificationStatus
  }
  return 'AI_DETECTED'
}

function EssayQuestionAiGradingCardView({
  question,
  answer,
  questionIndex,
  attemptId,
  assignmentId,
  aiResult=null,
  onScoreChange,
  onCommentChange,
  onAnswerChange,
  onOpenAttachment,
  onOpenDocx,
  onAiGradeSingle,
  isAiGradingSingle=false,
  gradingBusy=false,
}: EssayQuestionAiGradingCardProps) {
  const { loadingLocal, localAiResult, isDetailsExpanded, setIsDetailsExpanded,
    isStudentAnswerExpanded, setIsStudentAnswerExpanded, handleSingleGrade }=useEssayAiGrading({
      question, answer, questionIndex, attemptId, assignmentId, onAnswerChange, onCommentChange, onAiGradeSingle, onScoreChange,
    })
  const effectiveAiResult=
    normalizeAiResult(localAiResult, question.score)??
    normalizeAiResult(aiResult, question.score)??
    normalizeAiResult(answer.aiResult, question.score)??
    normalizeAiResult(answer.aiFeedbackJson, question.score)

  const hasTypedText=Boolean(answer.text?.trim())
  const hasFiles=Boolean(answer.attachments?.length)
  const showTextPane=hasTypedText||!hasFiles
  const showFilesPane=hasFiles

  const errorEdits=answer.errorClassificationEdits??{}
  const sourceFeedbackJson=useMemo(() => {
    if(typeof localAiResult==='string') return localAiResult
    if(localAiResult&&typeof localAiResult==='object') return JSON.stringify(localAiResult)
    return answer.aiFeedbackJson??(aiResult? JSON.stringify(aiResult):null)
  }, [localAiResult, answer.aiFeedbackJson, aiResult])

  const syncErrorEdits=(nextEdits: Record<string, LocalErrorEdit>) => {
    if(!onAnswerChange) return
    const draft=buildConfirmAiFeedbackJson(sourceFeedbackJson, question.score, nextEdits)
    onAnswerChange({ errorClassificationEdits: nextEdits, draftAiFeedbackJson: draft })
  }

  const updateErrorEdit=(error: StepErrorResult, patch: Partial<LocalErrorEdit>) => {
    const current=errorEdits[error.errorId]??{
      teacherAction: 'keep' as TeacherErrorAction,
      errorCode: error.errorCode,
      category: error.category,
      teacherNote: error.teacherNote??'',
    }
    let next: LocalErrorEdit={ ...current, ...patch }
    if(patch.errorCode) {
      next={
        ...next,
        errorCode: patch.errorCode,
        category: categoryForCode(patch.errorCode)??next.category,
        teacherAction: patch.teacherAction??(patch.errorCode!==error.errorCode? 'correct':next.teacherAction),
      }
    }
    syncErrorEdits({ ...errorEdits, [error.errorId]: next })
  }

  const isLoading=isAiGradingSingle||loadingLocal
  const needsReview=['NEEDS_REVIEW', 'HIGH_RISK_MANDATORY_REVIEW', 'MEDIUM_RISK_REVIEW_RECOMMENDED'].includes(effectiveAiResult?.reviewStatus?.toUpperCase()??'')
  const reviewTitle=effectiveAiResult?.reviewStatus?.toUpperCase()==='HIGH_RISK_MANDATORY_REVIEW'
    ? 'Bắt buộc giáo viên duyệt':'Khuyến nghị giáo viên duyệt'
  const missingRubric=question.hasRubric===false
  const hasAnswerContent=Boolean(answer.text?.trim()||answer.attachments?.length)
  const passedStepsCount=effectiveAiResult?.stepResults?.filter(
    (s) => s.status==='passed',
  ).length??0
  const partialStepsCount=effectiveAiResult?.stepResults?.filter(
    (s) => s.status==='partial',
  ).length??0

  return (
    <Spin className="essay-ai-question" spinning={isLoading} description={`AI đang chấm Câu ${questionIndex+1}...`}>
      <article className="assignment-grading__essay-card essay-ai-card">
        <div className="assignment-grading__question-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong>Câu {questionIndex+1}</strong>
            <span className="is-essay">Tự luận</span>
            {needsReview&&(
              <Popover
                title={reviewTitle}
                trigger="click"
                content={effectiveAiResult?.teacherReviewReasons?.length? (
                  <ul style={{ margin: 0, paddingLeft: 18, maxWidth: 320 }}>
                    {effectiveAiResult.teacherReviewReasons.map((reason, index) => <li key={index}>{reason}</li>)}
                  </ul>
                ):'Vui lòng kiểm tra kết quả chấm AI.'}
              >
                <button type="button" className="essay-ai-review-icon" aria-label={reviewTitle} title={reviewTitle}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M10.3 3.9a2 2 0 0 1 3.4 0l8 14.1a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3l8-14.1Z" fill="#facc15" stroke="#ea580c" strokeWidth="1.7" strokeLinejoin="round" />
                    <path d="M12 8v6" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
                    <circle cx="12" cy="17" r="1" fill="#7c2d12" />
                  </svg>
                </button>
              </Popover>
            )}
          </div>

          <div className="essay-head-actions" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Tooltip title={missingRubric? 'Câu này chưa có barem, vui lòng chấm thủ công':hasAnswerContent? 'Tự động chấm bài theo Barem':'Tự động trích xuất & chấm bài làm cho câu này'}>
              <Button
                size="small"
                loading={isLoading}
                disabled={gradingBusy||missingRubric}
                onClick={handleSingleGrade}
                className="btn-ai-single-grade"
                icon={<ThunderboltOutlined />}
              >
                Chấm
              </Button>
            </Tooltip>

            {answer.score!=null? (
              <em className={answer.score<=0? 'is-wrong':answer.score>=question.score? 'is-correct':'is-partial'}>
                {formatAiPoint(answer.score)}/{formatAiPoint(question.score)} điểm
              </em>
            ):(
              <em className="is-empty">Chưa chấm</em>
            )}
          </div>
        </div>

        {missingRubric&&(
          <div className="essay-no-rubric-notice" role="alert">
            <ExclamationCircleFilled />
            <span><strong>Câu này chưa có barem</strong>, AI không thể chấm. Vui lòng chấm thủ công và nhập điểm bên dưới.</span>
          </div>
        )}

        <AssignmentRichContent content={question.content} />
        <StemVisualFigure visual={question.visual} />

        {/* Student Answer Dropdown */}
        <div className="ai-step-checklist" style={{ marginTop: 24, border: '1px solid #e2e8f0', background: '#ffffff' }}>
          <button
            type="button"
            className="checklist-title-toggle is-student-answer"
            onClick={() => setIsStudentAnswerExpanded((prev) => !prev)}
            aria-expanded={isStudentAnswerExpanded}
          >
            <div className="checklist-title-left">
              {isStudentAnswerExpanded? <UpOutlined style={{ fontSize: 12, color: '#64748b' }} />:<DownOutlined style={{ fontSize: 12, color: '#64748b' }} />}
              <strong style={{ color: '#0f172a' }}>Bài làm của học sinh</strong>
              {answer.attachments?.length? (
                <Tag style={{ marginLeft: 8, fontSize: 11, border: 'none', background: '#f1f5f9', color: '#475569' }}>
                  {answer.attachments.length} tệp
                </Tag>
              ):null}
            </div>
          </button>

          {isStudentAnswerExpanded&&(
            <div className="checklist-items" style={{ padding: '16px 14px', borderTop: '1px solid #e2e8f0', background: '#ffffff' }}>
              <div className="assignment-grading__essay-answer" style={{ margin: 0, padding: 0, border: 'none', background: 'transparent' }}>
                {showTextPane? (
                  <section className="student-answer-section">
                    {hasTypedText? (
                      <div className="student-answer-section__text"><AssignmentRichContent content={answer.text??''} /></div>
                    ):(
                      <em className="student-answer-section__empty">(Học sinh chưa nhập văn bản bài làm)</em>
                    )}
                  </section>
                ):null}

                {showFilesPane&&answer.attachments? (
                  <section className="student-answer-section is-files">
                    <div className="assignment-grading__attachment-row">
                      {answer.attachments.map((attachment, attachmentIndex) => {
                        // Running image number across all attachments so labels keep counting up.
                        const imageOffset=answer.attachments!.slice(0, attachmentIndex).reduce(
                          (sum, item) => sum+(item.kind==='images'? (item.pageCount||1):0), 0)
                        return attachment.kind==='docx_preview'? (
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
                        ):(
                          <div className="assignment-grading__attachment-group" key={attachment.attachmentId}>
                            <b title={attachment.title}>{attachment.title}</b>
                            <div className="assignment-grading__attachment-pages">
                              {Array.from({ length: attachment.pageCount||1 }, (_, pageIndex) => (
                                <button
                                  type="button"
                                  key={pageIndex}
                                  className={`assignment-grading__attachment is-${attachment.kind==='pdf'? 'pdf':'image'}`}
                                  aria-label={
                                    attachment.kind==='pdf'
                                      ? pageIndex===0? `Xem ${attachment.title}`:`Xem ${attachment.title} Trang ${pageIndex+1}`
                                      :`Xem ${attachment.title} Ảnh ${pageIndex+1}`
                                  }
                                  title={`${attachment.title} · ${attachment.kind==='pdf'? `Trang ${pageIndex+1}`:`Ảnh ${imageOffset+pageIndex+1}`}`}
                                  onClick={() => onOpenAttachment?.(attachment, pageIndex)}
                                >
                                  <span className="assignment-grading__attachment-thumb" aria-hidden>
                                    {attachment.kind==='pdf'? <FilePdfOutlined />:<img src={attachment.imageUrls?.[pageIndex]} alt="" />}
                                  </span>
                                  <small>{attachment.kind==='pdf'? `Trang ${pageIndex+1}`:`Ảnh ${imageOffset+pageIndex+1}`}</small>
                                </button>
                              ))}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </section>
                ):null}
              </div>
            </div>
          )}
        </div>

        {/* {effectiveAiResult?.generalFeedback && <div className="step-feedback"><AssignmentRichContent content={prepareAiFeedbackMarkdown(effectiveAiResult.generalFeedback)} /></div>} */}
        {effectiveAiResult?.warning&&!effectiveAiResult.warning.startsWith('Chưa có barem chính thức')&&<Tag color="orange">{effectiveAiResult.warning}</Tag>}
        {effectiveAiResult?.detectedMethodName&&!effectiveAiResult.stepResults.length&&<Tag>{effectiveAiResult.detectedMethodName}</Tag>}
        {effectiveAiResult?.detectedAlternativeMethod&&!effectiveAiResult.stepResults.length&&<Tag color="purple">Cách giải khác — cần giáo viên kiểm tra</Tag>}

        {/* AI Evaluation Checklist breakdown (Collapsible Dropdown) */}
        {effectiveAiResult?.stepResults?.length? (
          <div className="ai-step-checklist">
            <button
              type="button"
              className="checklist-title-toggle is-ai-grading"
              onClick={() => setIsDetailsExpanded((prev) => !prev)}
              aria-expanded={isDetailsExpanded}
            >
              <div className="checklist-title-left">
                {isDetailsExpanded? <UpOutlined style={{ fontSize: 12 }} />:<DownOutlined style={{ fontSize: 12 }} />}
                <strong>{effectiveAiResult.detectedMethodName||'Chi tiết'}</strong>
                <Tag style={{ marginLeft: 6, fontSize: 11, lineHeight: '18px', border: 'none', background: '#dcfce7', color: '#15803d', fontWeight: 600 }}>
                  {passedStepsCount}/{effectiveAiResult.stepResults.length} bước đạt
                </Tag>
                {partialStepsCount>0&&(
                  <Tag style={{ marginLeft: 0, fontSize: 11, lineHeight: '18px', border: 'none', background: '#fef3c7', color: '#b45309', fontWeight: 600 }}>
                    {partialStepsCount} đạt một phần
                  </Tag>
                )}
                {effectiveAiResult.detectedAlternativeMethod&&(
                  <Tag className="tag-alt-method" style={{ marginLeft: 0, fontSize: 11, lineHeight: '18px', border: 'none', background: '#eef2ff', color: '#4338ca', fontWeight: 600 }}>
                    Cách giải sáng tạo
                  </Tag>
                )}
              </div>
            </button>

            {isDetailsExpanded&&(
              <div className="checklist-items" style={{ marginTop: 20 }}>
                <Timeline
                  items={effectiveAiResult.stepResults.map((step: StepEvaluationResult) => {
                    const isPassed=step.status==='passed'
                    const isPartial=step.status==='partial'
                    const stepTitle=`Bước ${step.stepNumber}${step.stepName? `: ${step.stepName}`:''}`
                    const stepTone=isPassed? 'is-passed':isPartial? 'is-partial':'is-failed'

                    return {
                      dot: isPassed? (
                        <CheckCircleFilled style={{ color: '#10b981', fontSize: 16 }} />
                      ):isPartial? (
                        <ExclamationCircleFilled style={{ color: '#f59e0b', fontSize: 16 }} />
                      ):(
                        <CloseCircleFilled style={{ color: '#ef4444', fontSize: 16 }} />
                      ),
                      children: (
                        <div className="step-info">
                          <div className="step-info-top" style={{ alignItems: 'flex-start' }}>
                            <div style={{ flex: 1, marginRight: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                                <div className="ai-step-rich-text" style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ fontWeight: 600 }}><AssignmentRichContent content={prepareAiFeedbackMarkdown(stepTitle)} /></div>
                                  {step.description&&step.description!==step.stepName&&step.description!==stepTitle&&<AssignmentRichContent content={prepareAiFeedbackMarkdown(step.description)} />}
                                </div>
                              </div>
                              {step.consequentialError&&(
                                <Tag color="orange" style={{ alignSelf: 'flex-start', margin: 0, fontSize: 10, lineHeight: '16px', fontWeight: 600 }}>
                                  ⚠️ Lỗi dây chuyền
                                </Tag>
                              )}
                              {!isPassed&&(step.errors?.length??0)>0&&(
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                                  {step.errors!.map((error) => {
                                    const edit=errorEdits[error.errorId]
                                    const statusPreview=previewStatus(error, edit)
                                    const code=edit?.errorCode??error.errorCode
                                    const category=edit?.category??categoryForCode(code)??error.category
                                    const rejected=statusPreview==='REJECTED'
                                    return (
                                      <div
                                        key={error.errorId}
                                        style={{
                                          border: '1px solid #e2e8f0',
                                          borderRadius: 8,
                                          padding: 8,
                                          background: rejected? '#f8fafc':'#fff',
                                          opacity: rejected? 0.75:1,
                                        }}
                                      >
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginBottom: 6 }}>
                                          <Tag color={statusPreview==='AI_DETECTED'? 'processing':statusPreview==='REJECTED'? 'default':'success'} style={{ margin: 0 }}>
                                            {statusPreview}
                                          </Tag>
                                          <span style={{ fontSize: 11, color: '#64748b' }}>{error.errorId}</span>
                                        </div>
                                        {error.evidence? (
                                          <div style={{ fontSize: 12, marginBottom: 6, color: '#334155' }}>
                                            {error.evidence.length>160? `${error.evidence.slice(0, 160)}…`:error.evidence}
                                          </div>
                                        ):null}
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
                                          <Select
                                            size="small"
                                            style={{ minWidth: 160 }}
                                            disabled={gradingBusy||rejected||!onAnswerChange}
                                            value={category}
                                            options={MATH_ERROR_CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
                                            onChange={(nextCategory) => {
                                              const codes=codesForCategory(nextCategory)
                                              updateErrorEdit(error, {
                                                category: nextCategory,
                                                errorCode: codes.includes(code)? code:codes[0]??code,
                                                teacherAction: 'correct',
                                              })
                                            }}
                                          />
                                          <Select
                                            size="small"
                                            style={{ minWidth: 200 }}
                                            disabled={gradingBusy||rejected||!onAnswerChange}
                                            value={code}
                                            options={codesForCategory(category).map((item) => ({ value: item, label: item }))}
                                            onChange={(nextCode) => updateErrorEdit(error, {
                                              errorCode: nextCode,
                                              category: categoryForCode(nextCode)??category,
                                              teacherAction: 'correct',
                                            })}
                                          />
                                          <Button
                                            size="small"
                                            danger={rejected}
                                            disabled={gradingBusy||!onAnswerChange}
                                            onClick={() => updateErrorEdit(error, {
                                              teacherAction: rejected? 'keep':'reject',
                                            })}
                                          >
                                            {rejected? 'Hoàn tác reject':'Reject'}
                                          </Button>
                                        </div>
                                        <Input.TextArea
                                          size="small"
                                          autoSize={{ minRows: 1, maxRows: 3 }}
                                          disabled={gradingBusy||!onAnswerChange}
                                          placeholder="Ghi chú giáo viên (teacherNote)"
                                          value={edit?.teacherNote??error.teacherNote??''}
                                          onChange={(event) => updateErrorEdit(error, {
                                            teacherNote: event.target.value,
                                            teacherAction: edit?.teacherAction==='reject'
                                              ? 'reject'
                                              :edit?.teacherAction==='correct'||event.target.value
                                                ? (edit?.teacherAction==='correct'? 'correct':'keep')
                                                : 'keep',
                                          })}
                                        />
                                      </div>
                                    )
                                  })}
                                </div>
                              )}
                            </div>
                            {step.awardedScore!=null&&step.maxScore!=null? (
                              <span className={`step-score ${step.maxScore===0? '':stepTone}`}>
                                {step.maxScore===0? 'Không tính điểm':`${formatAiPoint(step.awardedScore)}/${formatAiPoint(step.maxScore)} đ`}
                              </span>
                            ):step.deduction!=null&&(
                              <span className="step-score" style={{ marginTop: 2, color: step.deduction>0? '#b45309':'#64748b' }}>
                                {step.deduction>0? `Trừ ${formatAiPoint(step.deduction)} đ`:'Không trừ điểm'}
                              </span>
                            )}
                          </div>
                          {(step.feedback||step.evidence)&&(
                            <div className="step-feedback ai-step-rich-text">
                              {step.feedback? (
                                <section className={`step-feedback__row is-comment ${stepTone}`} aria-label="Nhận xét">
                                  <AssignmentRichContent content={prepareAiFeedbackMarkdown(step.feedback)} />
                                </section>
                              ):null}
                              {step.evidence? (
                                <section className="step-feedback__row is-evidence" aria-label="Bằng chứng trong bài làm">
                                  <span className="step-feedback__tag" title="Bằng chứng trích từ bài làm của học sinh">Bài làm</span>
                                  <AssignmentRichContent content={prepareAiFeedbackMarkdown(step.evidence)} />
                                </section>
                              ):null}
                            </div>
                          )}
                          {/* {step.confidence != null && <small>Độ tin cậy: {formatAiPoint(step.confidence * 100)}%</small>} */}
                        </div>
                      )
                    }
                  })}
                />
              </div>
            )}
          </div>
        ):null}

        {/* Teacher actual score override & feedback */}
        <div className="assignment-grading__score">
          <label>Điểm</label>
          <InputNumber
            style={{ borderRadius: 8 }}
            min={0}
            max={question.score}
            step={0.25}
            value={answer.score??undefined}
            disabled={gradingBusy}
            onChange={(value) => onScoreChange(typeof value==='number'? value:null)}
          />
          <span>/ {question.score} điểm</span>
          {answer.aiSuggestedScore!=null&&(
            <span style={{ marginLeft: 'auto', textAlign: 'right' }}>
              Điểm AI: {formatAiPoint(answer.aiSuggestedScore)}/{formatAiPoint(question.score)} điểm
            </span>
          )}
        </div>

        <Input.TextArea
          style={{ borderRadius: 8 }}
          autoSize={{ minRows: 2 }}
          value={answer.comment??''}
          disabled={gradingBusy}
          onChange={(event) => onCommentChange(event.target.value)}
          placeholder="Nhận xét hoặc chỉnh sửa góp ý cho học sinh..."
          className="essay-grading-comment-input"
        />

        {effectiveAiResult?.stepResults?.some((step) => (step.errors?.length??0)>0)&&(
          <Checkbox
            style={{ marginTop: 12 }}
            checked={Boolean(answer.confirmErrorClassifications)}
            disabled={gradingBusy||!onAnswerChange}
            onChange={(event) => onAnswerChange?.({ confirmErrorClassifications: event.target.checked })}
          >
            Xác nhận phân loại lỗi AI
          </Checkbox>
        )}
      </article>
    </Spin>
  )
}

export function EssayQuestionAiGradingCard(props: EssayQuestionAiGradingCardProps) {
  return <QueryBoundary><EssayQuestionAiGradingCardView {...props} /></QueryBoundary>
}
