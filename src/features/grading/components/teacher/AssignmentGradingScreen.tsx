import { AttemptViolationDetailModal } from '@/features/submissions'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { StemVisualFigure } from '@/shared/components/question-content/StemVisualFigure'
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  LeftOutlined,
  RightOutlined,
  SettingOutlined,
  SyncOutlined,
  ThunderboltOutlined,
  UndoOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { Button, Dropdown, type MenuProps } from 'antd'
import { BatchAiStatusNotice } from './BatchAiStatusNotice'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useBatchAiGrading } from '../../hooks/useBatchAiGrading'
import type { AssignmentGradingScreenProps } from '../../types/assignmentGradingScreen.types'
import type { SubmissionAttachment } from '../../types/submissionAnnotation.types'
import { formatDeadline, formatPoints } from '../../utils/teacherGradingDisplay'
import {
  EssayQuestionAiGradingCard,
  normalizeAiResult,
} from '../ai-grading/EssayQuestionAiGradingCard'
import { SubmissionAnnotationWorkspace } from '../annotation/SubmissionAnnotationWorkspace'
import { GradingScorePanel } from './GradingScorePanel'
import { PendingRubricReviewButton } from './PendingRubricReviewButton'
import { GradingStudentList } from './GradingStudentList'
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
  }, [selectedStudent?.studentId])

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

  const settingsItems: MenuProps['items'] = [
    {
      key: 'unpublish',
      icon: <UndoOutlined />,
      label: 'Chỉnh sửa lại đề',
      onClick: props.onUnpublish,
    },
    {
      key: props.isSoftDeleted ? 'restore' : 'delete',
      icon: props.isSoftDeleted ? <UndoOutlined /> : <DeleteOutlined />,
      danger: !props.isSoftDeleted,
      disabled: props.isSoftDeleted ? !props.onRestore : !props.onSoftDelete,
      label: props.isSoftDeleted ? 'Khôi phục' : 'Xóa',
      onClick: props.isSoftDeleted ? props.onRestore : props.onSoftDelete,
    },
  ]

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
          <Dropdown trigger={['click']} menu={{ items: settingsItems }}>
            <button
              type="button"
              className="assignment-grading__settings"
              aria-label="Cài đặt bài tập"
            >
              <SettingOutlined />
            </button>
          </Dropdown>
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
                      Nộp: {selectedStudent.submittedAt}
                      {selectedStudent.status === 'late' && <b>Nộp muộn</b>}
                    </>
                  ) : (
                    'Chọn học sinh đã nộp để chấm bài.'
                  )}
                </p>
              </div>
              {selectedStudent ? (
                <button
                  type="button"
                  className="assignment-grading__violation-button"
                  data-has-violations={currentViolationCount > 0}
                  onClick={() => setIsViolationModalOpen(true)}
                  aria-label="Xem chi tiết vi phạm"
                >
                  <WarningOutlined aria-hidden /> Vi phạm:{' '}
                  {currentViolationCount > 0
                    ? `${currentViolationCount} lần`
                    : 0}
                </button>
              ) : null}
            </div>
            <button
              type="button"
              className="assignment-grading__student-nav"
              disabled={!props.hasNext}
              onClick={() => props.onNavigateStudent(1)}
              aria-label="Học sinh sau"
            >
              <RightOutlined />
            </button>
          </header>
          <div className="assignment-grading__questions" ref={questionsRef}>
            {props.data.questions.map((question, index) => {
              const answer = answerByQuestionId.get(question.questionId)
              const qType = String(question.type || '').toLowerCase()

              if (qType === 'multiple_choice') {
                const hasSelection = Boolean(answer?.selectedOptionLabel)
                const correct =
                  hasSelection &&
                  answer?.selectedOptionLabel === question.correctOptionLabel
                return (
                  <article key={question.questionId}>
                    <div className="assignment-grading__question-head">
                      <div>
                        <strong>Câu {index + 1}</strong>
                        <span>Trắc nghiệm</span>
                      </div>
                      {hasSelection ? (
                        <em className={correct ? 'is-correct' : 'is-wrong'}>
                          {correct
                            ? `${formatPoints(question.score)} điểm`
                            : 'Sai'}
                        </em>
                      ) : null}
                    </div>
                    <AssignmentRichContent
                      content={question.content}
                      figureUrls={props.data.figureUrls}
                      figurePreviewUrls={props.data.figurePreviewUrls}
                    />
                    <StemVisualFigure visual={question.visual} />
                    <div className="assignment-grading__options">
                      {question.options?.map((option) => (
                        <div
                          key={option.label}
                          className={
                            hasSelection &&
                            answer?.selectedOptionLabel === option.label
                              ? correct
                                ? 'is-correct'
                                : 'is-wrong'
                              : ''
                          }
                        >
                          <b>{option.label}</b>
                          <AssignmentRichContent
                            content={option.content}
                            figureUrls={props.data.figureUrls}
                            figurePreviewUrls={props.data.figurePreviewUrls}
                          />
                        </div>
                      ))}
                    </div>
                    <p className="assignment-grading__correct-answer">
                      Đáp án đúng: <b>{question.correctOptionLabel}</b>
                    </p>
                  </article>
                )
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
