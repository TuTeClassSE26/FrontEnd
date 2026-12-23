import { useEffect } from 'react'
import { ArrowLeftOutlined, CheckCircleFilled, CheckOutlined, CloseOutlined, FileTextOutlined, MinusOutlined } from '@ant-design/icons'
import { GradedSubmissionViewer } from '@/features/grading'
import { getStudentReviewDocx, getStudentReviewFile } from '../../../api/studentAttempts.api'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { StemVisualFigure } from '@/shared/components/question-content/StemVisualFigure'
import { parseTrueFalseAnswer } from '@/shared/components/question-content/trueFalseAnswer'
import type { StudentAttemptResultResponse, StudentEssayStepResult } from '../../../types/studentAttemptApi.types'

interface Props {
  result: StudentAttemptResultResponse
  onBack: () => void
}

function formatSubmittedTime(rawDate?: string | null) {
  if (!rawDate) return '—'
  try {
    const d = new Date(rawDate)
    if (isNaN(d.getTime())) return rawDate
    const timeStr = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    const dateStr = d.toLocaleDateString('vi-VN')
    return `${timeStr} - ${dateStr}`
  } catch {
    return rawDate
  }
}

export function StudentAttemptResultScreen({ result, onBack }: Props) {

  useEffect(() => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {})
    }
  }, [])

  const isGraded = ['graded', 'completed'].includes((result.status || '').trim().toLowerCase())
  const showScores = isGraded && result.canViewScore === true && result.score != null
  const notice = result.canViewScore !== true
    ? 'Bài làm đã được ghi nhận. Kết quả và điểm số chi tiết sẽ được hiển thị khi tất cả học sinh nộp bài hoặc bài thi hết hạn.'
    : !isGraded ? 'Bài làm đang chờ giáo viên chấm.' : null

  const questions = [...(result.canViewScore === true ? result.questions ?? [] : [])].sort((a, b) => a.orderIndex - b.orderIndex)

  return (
    <main className="student-attempt-review-screen">
      <div className="review-main-wrapper">
        <button type="button" className="review-back-btn" onClick={onBack}>
          <ArrowLeftOutlined /><span>Quay lại</span>
        </button>

        <div className="review-header-card">
          <div className="review-header-left">
            <div className="review-doc-icon"><FileTextOutlined style={{ color: '#ea580c', fontSize: 24 }} /></div>
            <div className="review-header-info">
              <div className="review-title-row">
                <h1 className="review-main-title">Xem lại bài làm – {result.examTitle}</h1>
                {result.subjectName && <span className="review-subject-tag">{result.subjectName}</span>}
              </div>
              {result.categoryName && <p className="review-subtitle">{result.categoryName}</p>}
            </div>
          </div>

          <div className="review-header-right">
            <div className="review-status-pill">
              <CheckCircleFilled style={{ color: '#52C41A', fontSize: 16 }} />
              <span>Đã nộp</span>
            </div>
            <span className="review-submitted-at">Nộp lúc: {formatSubmittedTime(result.submittedAt)}</span>
            <span className="review-violation-badge">
              ⚠️ Vi phạm: {result.violationCount ?? 0} lần
            </span>
          </div>
        </div>


        {result.submitReason === 'TIME_EXPIRED' && <p className="review-notice-reason">Hết thời gian làm bài</p>}
        {result.submitReason === 'ANTI_CHEAT_VIOLATION' && <p className="review-notice-reason">Tự động nộp bài do vi phạm quy chế thi</p>}
        {notice && <p className="review-notice-reason" role="status">{notice}</p>}
        {showScores && <div className="result-stats-grid review-score-summary">
          <div className="result-stat-card stat-score">
            <span className="stat-icon-wrapper score-icon" aria-hidden><FileTextOutlined /></span>
            <div className="stat-info">
              <span className="stat-label">Điểm</span>
              <span className="stat-value text-navy">{result.score == null ? '—' : formatReviewScore(result.score)} / {result.totalScore == null ? '—' : formatReviewScore(result.totalScore)}</span>
            </div>
          </div>
          <div className="result-stat-card stat-correct">
            <span className="stat-icon-wrapper correct-icon" aria-hidden><CheckOutlined /></span>
            <div className="stat-info">
              <span className="stat-label">Đúng</span>
              <span className="stat-value text-green">{result.correctCount ?? '—'}</span>
            </div>
          </div>
          <div className="result-stat-card stat-wrong">
            <span className="stat-icon-wrapper wrong-icon" aria-hidden><CloseOutlined /></span>
            <div className="stat-info">
              <span className="stat-label">Sai</span>
              <span className="stat-value text-red">{result.wrongCount ?? '—'}</span>
            </div>
          </div>
          <div className="result-stat-card stat-unanswered">
            <span className="stat-icon-wrapper unanswered-icon" aria-hidden><MinusOutlined /></span>
            <div className="stat-info">
              <span className="stat-label">Chưa trả lời</span>
              <span className="stat-value text-amber">{result.unansweredCount ?? '—'}</span>
            </div>
          </div>
        </div>}
        {showScores && result.teacherFeedback?.trim() && (
          <div className="review-teacher-feedback">
            <div className="review-teacher-feedback-title">Nhận xét của giáo viên</div>
            <p>{result.teacherFeedback.trim()}</p>
          </div>
        )}



        <div className="review-questions-list">
          {questions.length === 0 && <p>Chưa có dữ liệu câu hỏi để xem lại.</p>}
          {questions.map((q, index) => {
            const isEssay = (q.questionType || '').toUpperCase() === 'ESSAY'
            const isTrueFalse = (q.questionType || '').toUpperCase() === 'TRUE_FALSE'
            const isSingleChoice = (q.questionType || '').toUpperCase() === 'SINGLE_CHOICE'
            const statementVerdicts = isTrueFalse ? parseTrueFalseAnswer(q.answerText) : {}
            const selected = new Set(q.selectedOptionIds ?? (q.selectedOptionId ? [q.selectedOptionId] : []))
            const correctSet = new Set(showScores ? q.correctOptionIds ?? [] : [])

            const computedEarnedScore = q.earnedScore ?? (
              q.isCorrect === true ? q.score :
              q.isCorrect === false ? 0 :
              (correctSet.size > 0 && Array.from(selected).every(id => correctSet.has(id)) && selected.size === correctSet.size) ? q.score : 0
            )

            return (
              <div className="review-question-card" key={q.questionId || `q-${index}`}>
                <div className="question-card-header">
                  <h2 className="question-number">Câu {index + 1}</h2>
                  {showScores && (
                    <span className={`question-score${isEssay && q.earnedScore == null ? ' is-pending' : ''}`}>
                      {isEssay && q.earnedScore == null
                        ? 'Chưa chấm'
                        : <>
                            <b>{formatReviewScore(isEssay ? q.earnedScore ?? 0 : computedEarnedScore)}</b>
                            <span>/{formatReviewScore(q.score)} điểm</span>
                          </>}
                    </span>
                  )}
                </div>

                <AssignmentRichContent className="question-content" content={q.content} />

                <StemVisualFigure visual={q.visual} />

                {isEssay ? (
                  <>
                    <div className="essay-answer-wrapper">
                      <span className="essay-answer-label">Bài làm của bạn</span>
                      <div className="review-essay-content">
                        {q.answerText && <p className="review-essay-text">{q.answerText}</p>}
                        {q.answerImageUrl && (
                          <img className="review-answer-image" src={q.answerImageUrl} alt="Bài làm tự luận đã nộp" />
                        )}
                        {!q.answerText && !q.answerImageUrl && !(q.files?.length) && <p>Chưa trả lời</p>}
                        {!!q.files?.length && (
                          <GradedSubmissionViewer
                            files={q.files}
                            assignmentId={result.examId}
                            attemptId={result.attemptId}
                            questionId={q.questionId}
                            loadFile={attachmentId => getStudentReviewFile(result.attemptId, q.questionId, attachmentId)}
                            loadDocx={attachmentId => getStudentReviewDocx(result.attemptId, q.questionId, attachmentId)}
                          />
                        )}
                      </div>
                    </div>
                    {showScores && q.feedback?.trim() && (
                      <div className="review-teacher-feedback">
                        <div className="review-teacher-feedback-title">Nhận xét của giáo viên</div>
                        <p>{q.feedback.trim()}</p>
                      </div>
                    )}
                    {showScores && (q.steps?.length ?? 0) > 0 && (
                      <div className="review-essay-steps">
                        <div className="review-teacher-feedback-title">Chi tiết chấm bài</div>
                        <ol>
                          {q.steps!.map((step, stepIndex) => {
                            const status = essayStepStatus(step.status)
                            const stepScore = essayStepScore(step)
                            const title = `Bước ${step.stepNumber}${step.stepName ? `: ${step.stepName}` : ''}`
                            const description = step.description?.trim()
                            const showDescription = Boolean(description && description !== step.stepName && description !== title)
                            return (
                              <li className="review-essay-step" key={`${q.questionId}-step-${step.stepNumber}-${stepIndex}`}>
                                <div className="review-essay-step-top">
                                  <strong>{title}</strong>
                                  {stepScore && <span>{stepScore}</span>}
                                </div>
                                <span className={`review-essay-step-status ${status.tone}`}>{status.label}</span>
                                {step.consequentialError && <span className="review-essay-step-chain">Lỗi dây chuyền</span>}
                                {showDescription && <AssignmentRichContent content={description!} />}
                                {step.feedback?.trim() && <AssignmentRichContent className="review-essay-step-note" content={step.feedback.trim()} />}
                                {step.evidence?.trim() && <AssignmentRichContent className="review-essay-step-note" content={step.evidence.trim()} />}
                              </li>
                            )
                          })}
                        </ol>
                      </div>
                    )}
                  </>
                ) : isTrueFalse ? (
                  <div className="options-list-stacked">
                    {[...q.choices].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)).map((choice, choiceIndex) => {
                      const label = String.fromCharCode(97 + choiceIndex)
                      const studentValue = statementVerdicts[choice.optionId]
                      const studentLabel = studentValue === true ? 'Đúng' : studentValue === false ? 'Sai' : 'Chưa chọn'
                      const keyIsTrue = correctSet.has(choice.optionId)
                      const matched = studentValue === keyIsTrue
                      const rowStateClass = !showScores || studentValue === undefined
                        ? ''
                        : matched ? 'choice-selected-green' : 'choice-selected-red'
                      return (
                        <div key={choice.optionId} className={`choice-option-row ${rowStateClass}`.trim()}>
                          <strong>{label}</strong>
                          <AssignmentRichContent className="choice-text" content={choice.content} />
                          <span>{studentLabel}{showScores ? ` · Đáp án ${keyIsTrue ? 'Đúng' : 'Sai'}` : ''}</span>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className={isSingleChoice ? 'options-grid-horizontal' : 'options-list-stacked'}>
                    {[...q.choices].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)).map((choice) => {
                      const isSelected = selected.has(choice.optionId)
                      const isKnownCorrect = (choice as { isCorrect?: boolean }).isCorrect === true || correctSet.has(choice.optionId)

                      let rowStateClass = ''
                      if (showScores && (correctSet.size > 0 || (choice as { isCorrect?: boolean }).isCorrect != null || q.isCorrect != null)) {
                        if (isSelected) {
                          rowStateClass = isKnownCorrect ? 'choice-selected-green' : 'choice-selected-red'
                        } else if (isKnownCorrect) {
                          rowStateClass = 'choice-correct-unselected'
                        }
                      } else if (isSelected) {
                        rowStateClass = 'choice-selected-neutral'
                      }

                      return (
                        <div
                          key={choice.optionId}
                          className={`choice-option-row ${rowStateClass}`.trim()}
                        >
                          <input
                            type={isSingleChoice ? 'radio' : 'checkbox'}
                            checked={isSelected}
                            readOnly
                            aria-label={choice.content}
                            className="sr-only choice-hidden-input"
                          />
                          {isSingleChoice ? (
                            rowStateClass === 'choice-selected-red' ? (
                              <span className="review-radio-icon is-wrong">
                                <span className="review-radio-inner-dot" />
                              </span>
                            ) : rowStateClass === 'choice-selected-green' ? (
                              <span className="review-radio-icon is-correct">
                                <span className="review-radio-inner-dot" />
                              </span>
                            ) : rowStateClass === 'choice-correct-unselected' ? (
                              <span className="review-radio-icon is-correct-unselected">
                                <span className="review-radio-inner-dot dot-green" />
                              </span>
                            ) : rowStateClass === 'choice-selected-neutral' ? (
                              <span className="review-radio-icon is-checked">
                                <span className="review-radio-inner-dot" />
                              </span>
                            ) : (
                              <span className="review-radio-icon is-empty" />
                            )
                          ) : (
                            rowStateClass === 'choice-selected-red' ? (
                              <span className="review-checkbox-icon is-wrong">
                                <CheckOutlined style={{ color: '#FFFFFF', fontSize: 11 }} />
                              </span>
                            ) : rowStateClass === 'choice-selected-green' ? (
                              <span className="review-checkbox-icon is-correct">
                                <CheckOutlined style={{ color: '#FFFFFF', fontSize: 11 }} />
                              </span>
                            ) : rowStateClass === 'choice-correct-unselected' ? (
                              <span className="review-checkbox-icon is-correct-unselected">
                                <CheckOutlined style={{ color: '#52C41A', fontSize: 11 }} />
                              </span>
                            ) : rowStateClass === 'choice-selected-neutral' ? (
                              <span className="review-checkbox-icon is-checked">
                                <CheckOutlined style={{ color: '#FFFFFF', fontSize: 11 }} />
                              </span>
                            ) : (
                              <span className="review-checkbox-icon is-empty" />
                            )
                          )}
                          <AssignmentRichContent className="choice-text" content={choice.content} />
                        </div>
                      )
                    })}
                  </div>
                )}
                {showScores && !isTrueFalse && correctSet.size > 0 && (
                  <div className="review-correct-answer-box">
                    <div className="correct-answer-title">Đáp án đúng:</div>
                    <div className="correct-answer-content">
                      {[...q.choices]
                        .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
                        .filter(c => correctSet.has(c.optionId))
                        .map(c => (
                          <AssignmentRichContent key={c.optionId} content={c.content} />
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </main>
  )
}

function formatReviewScore(value: number) {
  return value.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
}

function essayStepStatus(status: string) {
  const value = status.trim().toLowerCase()
  if (value === 'passed' || value === 'correct') return { label: 'Đạt', tone: 'is-passed' }
  if (value === 'partial') return { label: 'Đạt một phần', tone: 'is-partial' }
  return { label: 'Chưa đạt', tone: 'is-failed' }
}

function essayStepScore(step: StudentEssayStepResult) {
  if (step.awardedScore == null || step.maxScore == null) return null
  if (step.maxScore === 0) return 'Không tính điểm'
  return `${formatReviewScore(step.awardedScore)}/${formatReviewScore(step.maxScore)} điểm`
}
