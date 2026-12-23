import { AttemptViolationDetailModal } from '@/features/submissions'
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  LeftOutlined,
  RightOutlined,
  SyncOutlined,
  ThunderboltOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { Button } from 'antd'
import { BatchAiStatusNotice } from './BatchAiStatusNotice'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useBatchAiGrading } from '../../hooks/useBatchAiGrading'
import type { AssignmentGradingScreenProps } from '../../types/assignmentGradingScreen.types'
import type { SubmissionAttachment } from '../../types/submissionAnnotation.types'
import { formatDeadline } from '../../utils/teacherGradingDisplay'
import {
  EssayQuestionAiGradingCard,
  normalizeAiResult,
} from '../ai-grading/EssayQuestionAiGradingCard'
import { SubmissionAnnotationWorkspace } from '../annotation/SubmissionAnnotationWorkspace'
import { GradingScorePanel } from './GradingScorePanel'
import { PendingRubricReviewButton } from './PendingRubricReviewButton'
import { GradingStudentList } from './GradingStudentList'
import { MultipleChoiceQuestionReview, TrueFalseQuestionReview } from './ObjectiveQuestionReview'
import { ResizableGradingLayout } from './ResizableGradingLayout'

import { BatchAiGradingModal } from './BatchAiGradingModal'
import { useRubricGenerating } from '../../services/rubricGeneratingStore'
import './assignment-grading.css'

const DocxSubmissionPreview = lazy(async () => {
  const module = await import('../docx-preview/DocxSubmissionPreview')
  return { default: module.DocxSubmissionPreview }
})

export function AssignmentGradingScreen(props: AssignmentGradingScreenProps) {
  const [openedAttachment, setOpenedAttachment] = useState<{
    attachment: SubmissionAttachment
    questionId: string
    pageIndex: number
    imageAttachments?: SubmissionAttachment[]
  } | null>(null)
  const [openedDocx, setOpenedDocx] = useState<{
    attachment: SubmissionAttachment
    questionId: string
  } | null>(null)
  const [isViolationModalOpen, setIsViolationModalOpen] = useState(false)
  const [syncedViolationCounts, setSyncedViolationCounts] = useState<
    Record<string, number>
  >({})
  const questionsRef = useRef<HTMLDivElement>(null)
  const {
    isBatchModalOpen,
    setIsBatchModalOpen,
    isBatchRunning,
    batchState,
    batchError,
    batchProgress,
    batchTotal,
    showBatchCompleted,
    startBatchJob,
  } = useBatchAiGrading(props)

  const isGeneratingRubric = useRubricGenerating(props.data.assignmentId)
  const selectedStudent = props.selectedStudent
  const gradingLocked = !selectedStudent || props.gradingBusy
  const currentViolationCount =
    (selectedStudent
      ? (syncedViolationCounts[selectedStudent.studentId] ??
        selectedStudent.violationCount)
      : 0) ?? 0

  useEffect(() => {
    setOpenedAttachment(null)
    setOpenedDocx(null)
    setIsViolationModalOpen(false)
    // A new student starts reading from question 1, not where the previous one was left.
    questionsRef.current?.scrollTo?.({ top: 0 })
  }, [selectedStudent?.studentId])

  const overlayOpen =
    openedAttachment !== null ||
    openedDocx !== null ||
    isViolationModalOpen ||
    isBatchModalOpen
  const { hasPrevious, hasNext, onNavigateStudent } = props
  useEffect(() => {
    if (overlayOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (isKeyboardInteractiveTarget(event.target) || isAnyDialogOpen()) return
      if (event.key === 'ArrowLeft' && hasPrevious) {
        event.preventDefault()
        onNavigateStudent(-1)
      } else if (event.key === 'ArrowRight' && hasNext) {
        event.preventDefault()
        onNavigateStudent(1)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [overlayOpen, hasPrevious, hasNext, onNavigateStudent])

  const studentPosition = selectedStudent
    ? props.data.students.findIndex(
        (student) => student.studentId === selectedStudent.studentId,
      ) + 1
    : 0

  const answerByQuestionId = new Map(
    (selectedStudent?.answers ?? []).map((answer) => [
      answer.questionId,
      answer,
    ]),
  )
  const essayQuestions = props.data.questions.filter(
    (question) => question.type === 'essay',
  )
  const essayCount = essayQuestions.length
  const emptyAnswerSummary = props.data.students.flatMap((student) =>
      essayQuestions
        .filter((question) => {
          const answer = student.answers.find(
            (item) => item.questionId === question.questionId,
          )
          const text = answer?.text?.trim() ?? ''
          return (
            (text === '' || text === '(Học sinh chưa nhập bài làm)') &&
            !(answer?.attachments?.length || answer?.imageUrls?.length)
          )
        })
        .map((question) => ({
          student: student.name,
          question: props.data.questions.indexOf(question) + 1,
        })),
    )


  return (
    <main className="assignment-grading">
      <header className="assignment-grading__top">
        <div className="assignment-grading__title-wrap">
          <button
            type="button"
            className="assignment-grading__back"
            onClick={props.onBack}
            aria-label="Quay lại bài tập"
          >
            <ArrowLeftOutlined />
          </button>
          <div className="assignment-grading__title-inline">
            <h1>{props.data.title}</h1>
            <p>
              {props.data.className} · Hạn nộp:{' '}
              {formatDeadline(props.data.deadline)}
            </p>
            {(batchError || batchState === 'failed' || batchState === 'unknown') && (
              <BatchAiStatusNotice
                severity={batchState === 'failed' ? 'error' : 'warning'}
                state={batchState === 'unknown' ? 'unknown' : 'failed'}
                reason={batchError}
                emptyAnswers={emptyAnswerSummary}
              />
            )}
          </div>
        </div>
        <div className="assignment-grading__top-actions">
          <PendingRubricReviewButton
            assignmentId={props.data.assignmentId}
            onStartGrading={() => {
              void startBatchJob()
            }}
          />
          {essayCount > 0 &&
            (() => {
              const completedBatchCount = batchProgress
              const totalBatchCount = batchTotal
              return (
                <Button
                  type="primary"
                  icon={
                    isGeneratingRubric && !isBatchRunning ? (
                      <SyncOutlined spin />
                    ) : isBatchRunning ? (
                      <ThunderboltOutlined />
                    ) : showBatchCompleted ? (
                      <CheckCircleOutlined />
                    ) : (
                      <ThunderboltOutlined />
                    )
                  }
                  onClick={() => setIsBatchModalOpen(true)}
                  className={`btn-ai-batch-grade ${!isBatchRunning && showBatchCompleted ? 'is-completed' : ''}`}
                  loading={isBatchRunning}
                  disabled={props.gradingBusy}
                >
                  {isGeneratingRubric && !isBatchRunning
                    ? 'Đang tạo barem...'
                    : isBatchRunning
                    ? `Đang chấm AI... ${completedBatchCount}/${totalBatchCount} học sinh`
                    : showBatchCompleted
                      ? 'Đã chấm xong'
                      : `Chấm tự động cả lớp`}
                </Button>
              )
            })()}
        </div>
      </header>

      <ResizableGradingLayout>
        <GradingStudentList props={props} />

        <section className="assignment-grading__work">
          <header className="assignment-grading__student-header">
            <button
              type="button"
              className="assignment-grading__student-nav"
              disabled={!props.hasPrevious}
              onClick={() => props.onNavigateStudent(-1)}
              aria-label="Học sinh trước"
              title="Học sinh trước (phím ←)"
            >
              <LeftOutlined />
            </button>
            <div className="assignment-grading__student-summary">
              <span
                className={`assignment-grading__header-avatar${selectedStudent ? '' : ' assignment-grading__placeholder-avatar'}`}
                style={{ background: selectedStudent?.color ?? '#9aa8b8' }}
              >
                {selectedStudent?.initials ?? '—'}
              </span>
              <div>
                <h2>{selectedStudent?.name ?? 'Chưa có bài làm để chấm'}</h2>
                <p>
                  {selectedStudent ? (
                    <>
                      {studentPosition > 0 ? (
                        <span className="assignment-grading__student-position">
                          {studentPosition}/{props.data.students.length} ·{' '}
                        </span>
                      ) : null}
                      Nộp: {selectedStudent.submittedAt}
                      {selectedStudent.status === 'late' && <b>Nộp muộn</b>}
                    </>
                  ) : (
                    'Chọn học sinh đã nộp để chấm bài.'
                  )}
                </p>
              </div>
              {selectedStudent && currentViolationCount > 0 ? (
                <button
                  type="button"
                  className="assignment-grading__violation-button"
                  data-has-violations={currentViolationCount > 0}
                  onClick={() => setIsViolationModalOpen(true)}
                  aria-label="Xem chi tiết vi phạm"
                >
                  <WarningOutlined aria-hidden /> Vi phạm: {currentViolationCount} lần
                </button>
              ) : null}
            </div>
            <button
              type="button"
              className="assignment-grading__student-nav"
              disabled={!props.hasNext}
              onClick={() => props.onNavigateStudent(1)}
              aria-label="Học sinh sau"
              title="Học sinh sau (phím →)"
            >
              <RightOutlined />
            </button>
          </header>
          <div className="assignment-grading__questions" ref={questionsRef}>
            {props.data.questions.map((question, index) => {
              const answer = answerByQuestionId.get(question.questionId)
              const qType = String(question.type || '').toLowerCase()

              const reviewProps = {
                question,
                answer,
                index,
                hasStudent: Boolean(selectedStudent),
                figureUrls: props.data.figureUrls,
                figurePreviewUrls: props.data.figurePreviewUrls,
              }
              if (qType === 'true_false') {
                return <TrueFalseQuestionReview key={question.questionId} {...reviewProps} />
              }
              if (qType === 'multiple_choice') {
                return <MultipleChoiceQuestionReview key={question.questionId} {...reviewProps} />
              }

              // Essay question — render with AI grading card
              const essayAnswer = answer ?? {
                questionId: question.questionId,
                score: null,
                comment: '',
                text: '',
                attachments: [],
              }
              const imageAttachments = (essayAnswer.attachments ?? []).filter(
                (item) => item.kind === 'images',
              )
              return (
                <EssayQuestionAiGradingCard
                  key={question.questionId}
                  question={{
                    questionId: question.questionId,
                    content: question.content,
                    score: question.score,
                    type: 'essay',
                    hasRubric: question.hasRubric,
                    visual: question.visual,
                  }}
                  answer={{
                    questionId: essayAnswer.questionId,
                    score: essayAnswer.score,
                    comment: essayAnswer.comment ?? '',
                    text: essayAnswer.text ?? '',
                    attachments: (essayAnswer.attachments ?? []).map((a) => ({
                      attachmentId: a.attachmentId,
                      title: a.title,
                      kind: a.kind,
                      pageCount: a.pageCount,
                      imageUrls: a.imageUrls,
                      pdfUrl: a.pdfUrl,
                      description: a.description,
                    })),
                    aiResult: normalizeAiResult(
                      essayAnswer.aiResult,
                      question.score,
                    ),
                    aiFeedbackJson: essayAnswer.aiFeedbackJson,
                    aiSuggestedScore: essayAnswer.aiSuggestedScore,
                    gradingStatus: essayAnswer.gradingStatus,
                    confirmErrorClassifications: essayAnswer.confirmErrorClassifications,
                    draftAiFeedbackJson: essayAnswer.draftAiFeedbackJson,
                    errorClassificationEdits: essayAnswer.errorClassificationEdits,
                  }}
                  questionIndex={index}
                  attemptId={selectedStudent?.attemptId}
                  assignmentId={props.data.assignmentId}
                  sessionTitle={props.data.title}
                  onScoreChange={(score) =>
                    props.onAnswerChange(question.questionId, { score })
                  }
                  onCommentChange={(comment) =>
                    props.onAnswerChange(question.questionId, { comment })
                  }
                  onAnswerChange={(changes) =>
                    props.onAnswerChange(question.questionId, changes)
                  }
                  gradingBusy={Boolean(gradingLocked)}
                  onOpenAttachment={(attachment, pageIndex) =>
                    setOpenedAttachment({
                      attachment,
                      questionId: question.questionId,
                      pageIndex,
                      imageAttachments,
                    })
                  }
                  onOpenDocx={(attachment) =>
                    setOpenedDocx({
                      attachment,
                      questionId: question.questionId,
                    })
                  }
                />
              )
            })}
          </div>
        </section>

        <GradingScorePanel props={props} questionsRef={questionsRef} />
      </ResizableGradingLayout>

      <SubmissionAnnotationWorkspace
        open={openedAttachment !== null}
        attachment={openedAttachment?.attachment ?? null}
        imageAttachments={openedAttachment?.imageAttachments}
        initialPageIndex={openedAttachment?.pageIndex}
        score={
          openedAttachment
            ? (answerByQuestionId.get(openedAttachment.questionId)?.score ??
              null)
            : null
        }
        maxScore={
          openedAttachment
            ? (props.data.questions.find(
                (question) =>
                  question.questionId === openedAttachment.questionId,
              )?.score ?? 0)
            : 0
        }
        context={{
          assignmentId: props.data.assignmentId,
          studentId: selectedStudent?.studentId ?? '',
          questionId: openedAttachment?.questionId ?? '',
          attemptId: selectedStudent?.attemptId,
        }}
        onSaveScore={(score) => {
          if (openedAttachment)
            props.onAnswerChange(openedAttachment.questionId, { score })
        }}
        onClose={() => setOpenedAttachment(null)}
      />
      {openedDocx && selectedStudent ? (
        <Suspense fallback={null}>
          <DocxSubmissionPreview
            open
            fileName={openedDocx.attachment.title}
            attachmentId={openedDocx.attachment.attachmentId}
            attemptId={selectedStudent.attemptId}
            context={{
              assignmentId: props.data.assignmentId,
              studentId: selectedStudent.studentId,
              questionId: openedDocx.questionId,
              attemptId: selectedStudent.attemptId,
            }}
            score={answerByQuestionId.get(openedDocx.questionId)?.score ?? null}
            maxScore={
              props.data.questions.find(
                (question) => question.questionId === openedDocx.questionId,
              )?.score ?? 0
            }
            onSaveScore={(next) =>
              props.onAnswerChange(openedDocx.questionId, { score: next })
            }
            onClose={() => setOpenedDocx(null)}
          />
        </Suspense>
      ) : null}
      {selectedStudent ? (
        <AttemptViolationDetailModal
          open={isViolationModalOpen}
          onClose={() => setIsViolationModalOpen(false)}
          studentName={selectedStudent.name}
          examTitle={props.data.title}
          violationCount={currentViolationCount}
          attemptId={selectedStudent.attemptId}
          assignmentId={props.data.assignmentId}
          onCountLoaded={(count) => {
            setSyncedViolationCounts((prev) => ({
              ...prev,
              [selectedStudent.studentId]: count,
            }))
          }}
        />
      ) : null}

      <BatchAiGradingModal
        open={isBatchModalOpen}
        assignmentId={props.data.assignmentId}
        submissionCount={props.data.students.length}
        loading={isBatchRunning}
        onCancel={() => setIsBatchModalOpen(false)}
        onStart={() => {
          void startBatchJob()
        }}
      />
    </main>
  )
}

function isKeyboardInteractiveTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  if (target.closest('input, textarea, select, [role="slider"], [role="separator"], [role="dialog"], .ant-select, .ant-dropdown'))
    return true
  return false
}

// Modals opened by child components (rubric review, confirm dialogs…) also own the arrow keys.
function isAnyDialogOpen() {
  return Array.from(
    document.querySelectorAll('.ant-modal-wrap, .ant-drawer-open, .ant-image-preview-wrap, .ant-image-preview, [role="dialog"][aria-modal="true"]'),
  ).some((element) => element.getClientRects().length > 0)
}
