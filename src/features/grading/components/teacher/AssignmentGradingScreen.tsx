import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  LeftOutlined,
  RightOutlined,
  SearchOutlined,
  SettingOutlined,
  ThunderboltOutlined,
  UndoOutlined,
} from '@ant-design/icons'
import { Button, Dropdown, type MenuProps, message } from 'antd'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { AttemptViolationDetailModal } from '@/features/submissions'
import type { TeacherGradingAnswer, TeacherGradingStudent, TeacherGradingViewData } from '../../types/teacherGrading.types'
import { SubmissionAnnotationWorkspace } from '../annotation/SubmissionAnnotationWorkspace'
import type { SubmissionAttachment } from '../../types/submissionAnnotation.types'
import { EssayQuestionAiGradingCard } from '../ai-grading/EssayQuestionAiGradingCard'
import { teacherGradingApi } from '../../api/teacherGrading.api'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { startAppHub, subscribeEssayBatchCompleted } from '@/shared/services/realtime/appHubConnection'
import {
  clearBatchAiGradingPending,
  failBatchAiGradingPending,
  getBatchAiGradingAssignmentId,
  isBatchAiGradingCompleted,
  isBatchAiGradingPending,
  markBatchAiGradingPending,
  subscribeBatchAiGradingStore,
} from '../../services/batchAiGradingStore'
import { BatchAiGradingModal } from './BatchAiGradingModal'
import './assignment-grading.css'

const DocxSubmissionPreview = lazy(async () => {
  const module = await import('../docx-preview/DocxSubmissionPreview')
  return { default: module.DocxSubmissionPreview }
})

interface AssignmentGradingScreenProps {
  data: TeacherGradingViewData
  selectedStudent: TeacherGradingStudent | null
  visibleStudents: TeacherGradingStudent[]
  filter: 'all' | 'needs_grading'
  search: string
  hasPrevious: boolean
  hasNext: boolean
  onBack: () => void
  onSearchChange: (value: string) => void
  onFilterChange: (value: 'all' | 'needs_grading') => void
  onSelectStudent: (studentId: string) => void
  onNavigateStudent: (direction: -1 | 1) => void
  onAnswerChange: (questionId: string, changes: Partial<TeacherGradingAnswer>) => void
  onGeneralCommentChange: (value: string) => void
  onGradeAndNext: () => void
  isSoftDeleted: boolean
  onSoftDelete: () => void
  onRestore: () => void
  onUnpublish: () => void
  onRefreshData?: (silent?: boolean) => void
}

function formatPoints(value: number) {
  return (Math.round(value * 100) / 100).toFixed(1).replace(/\.0$/, '')
}

function formatDeadline(deadline: string | null) {
  if (!deadline) return 'Không có hạn nộp'
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(deadline))
}

function statusLabel(student: TeacherGradingStudent) {
  if (student.status === 'needs_grading') return 'Cần chấm'
  if (student.status === 'late') return 'Nộp muộn'
  if (student.finalScore != null) return `${formatPoints(student.finalScore)} điểm`
  return `${formatPoints(student.subtotal)} điểm`
}

function saveStateLabel(state: TeacherGradingStudent['saveState']) {
  if (state === 'saving') return 'Đang lưu…'
  if (state === 'saved') return 'Đã lưu'
  if (state === 'error') return 'Lưu thất bại'
  return ''
}

function isBatchAiResolved(students: TeacherGradingStudent[]) {
  return students.length > 0 && students.every((student) =>
    student.status === 'graded' || student.pendingEssayCount === 0
  )
}

export function AssignmentGradingScreen(props: AssignmentGradingScreenProps) {
  const [openedAttachment, setOpenedAttachment] = useState<{ attachment: SubmissionAttachment; questionId: string; pageIndex: number; imageAttachments?: SubmissionAttachment[] } | null>(null)
  const [openedDocx, setOpenedDocx] = useState<{ attachment: SubmissionAttachment; questionId: string } | null>(null)
  const [isViolationModalOpen, setIsViolationModalOpen] = useState(false)
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false)
  const [isBatchRunning, setIsBatchRunning] = useState(() => isBatchAiGradingPending(props.data.assignmentId))
  const [isBatchCompleted, setIsBatchCompleted] = useState(() => isBatchAiGradingCompleted(props.data.assignmentId))
  const [batchProgress, setBatchProgress] = useState(0)

  const selectedStudent = props.selectedStudent
  const gradingLocked = !selectedStudent

  useEffect(() => {
    setOpenedAttachment(null)
    setOpenedDocx(null)
    setIsViolationModalOpen(false)
  }, [selectedStudent?.studentId])

  // SignalR: listen for batch essay grading completion
  useEffect(() => {
    void startAppHub()
    const unsub = subscribeEssayBatchCompleted((payload) => {
      const pAssignmentId = getBatchAiGradingAssignmentId(payload)
      if (pAssignmentId && pAssignmentId !== props.data.assignmentId) return
      setIsBatchRunning(false)
      setIsBatchCompleted(true)
      clearBatchAiGradingPending(props.data.assignmentId)
      props.onRefreshData?.(true)
    })
    return () => { unsub() }
  }, [props.data.assignmentId, props.onRefreshData])

  useEffect(() => {
    setIsBatchRunning(isBatchAiGradingPending(props.data.assignmentId))
    setIsBatchCompleted(isBatchAiGradingCompleted(props.data.assignmentId))
    return subscribeBatchAiGradingStore(() => {
      setIsBatchRunning(isBatchAiGradingPending(props.data.assignmentId))
      setIsBatchCompleted(isBatchAiGradingCompleted(props.data.assignmentId))
    })
  }, [props.data.assignmentId])

  useEffect(() => {
    if (!isBatchRunning) return
    if (isBatchAiResolved(props.data.students)) {
      setIsBatchRunning(false)
      setIsBatchCompleted(true)
      clearBatchAiGradingPending(props.data.assignmentId)
      return
    }

    const timer = window.setInterval(() => {
      props.onRefreshData?.(true)
    }, 4000)

    return () => window.clearInterval(timer)
  }, [isBatchRunning, props.data.assignmentId, props.data.students, props.onRefreshData])

  const gradedCount = props.data.students.filter((student) => student.status === 'graded').length
  const completion = props.data.students.length ? Math.round((gradedCount / props.data.students.length) * 100) : 0
  const answerByQuestionId = new Map((selectedStudent?.answers ?? []).map((answer) => [answer.questionId, answer]))
  const mcScore = selectedStudent?.mcqEarned
    ?? props.data.questions.filter((question) => question.type === 'multiple_choice').reduce((sum, question) => sum + (answerByQuestionId.get(question.questionId)?.score ?? 0), 0)
  const essayQuestions = props.data.questions.filter((question) => question.type === 'essay')
  const essayScore = essayQuestions.reduce((sum, question) => sum + (answerByQuestionId.get(question.questionId)?.score ?? 0), 0)
  const mcMax = selectedStudent?.mcqMax || props.data.questions.filter((question) => question.type === 'multiple_choice').reduce((sum, question) => sum + question.score, 0)
  const essayMax = selectedStudent?.essayMax || essayQuestions.reduce((sum, question) => sum + question.score, 0)
  const showEssayScore = essayQuestions.some((question) => answerByQuestionId.get(question.questionId)?.score != null)
  const displayedTotal = selectedStudent?.finalScore ?? selectedStudent?.subtotal ?? 0
  const essayCount = essayQuestions.length

  const isAllAiGraded = useMemo(() => {
    if (!props.data.students.length || !essayQuestions.length) return false
    return props.data.students.every((student) =>
      essayQuestions.every((q) => {
        const answer = student.answers.find((a) => a.questionId === q.questionId)
        return Boolean(answer && (answer.score != null || (answer as any).aiSuggestedScore != null || (answer as any).aiFeedbackJson))
      })
    )
  }, [props.data, essayQuestions])

  const showBatchCompleted = isBatchCompleted || isAllAiGraded

  const startBatchJob = async () => {
    setIsBatchRunning(true)
    setIsBatchCompleted(false)
    setIsBatchModalOpen(false)
    setBatchProgress(0)
    markBatchAiGradingPending(props.data.assignmentId)
    message.info(`Đã gửi ${props.data.students.length} bài nộp vào hàng đợi chấm bài tự động. Tiến trình đang xử lý...`)

    try {
      const result = await teacherGradingApi.batchGradeAi(props.data.assignmentId)
      setBatchProgress(result.totalSubmissionsQueued)
      setIsBatchRunning(true)
      setIsBatchCompleted(false)
      message.success(`Đã đưa ${result.totalSubmissionsQueued} bài nộp (${result.totalEssayQuestionsQueued} câu tự luận) vào hàng đợi chấm AI.`)
      props.onRefreshData?.(true)
    } catch (err) {
      setIsBatchRunning(false)
      failBatchAiGradingPending(props.data.assignmentId)
      message.error(getApiErrorMessage(err, 'Không thể khởi tạo tiến trình chấm bài tự động cả lớp.'))
    }
  }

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
      label: props.isSoftDeleted ? 'Khôi phục' : 'Xóa',
      onClick: props.isSoftDeleted ? props.onRestore : props.onSoftDelete,
    },
  ]

  return <main className="assignment-grading">
    <header className="assignment-grading__top">
      <div className="assignment-grading__title-wrap">
        <button type="button" className="assignment-grading__back" onClick={props.onBack} aria-label="Quay lại bài tập"><ArrowLeftOutlined /></button>
        <div><h1>{props.data.title}</h1><p>{props.data.className} · Hạn nộp: {formatDeadline(props.data.deadline)}</p></div>
      </div>
      <div className="assignment-grading__top-actions">
        {essayCount > 0 && (() => {
          const completedBatchCount = props.data.students.filter((student) => student.status === 'graded' || student.pendingEssayCount === 0).length
          const totalBatchCount = batchProgress > 0 ? batchProgress : props.data.students.length
          return (
            <Button
              type="primary"
              icon={isBatchRunning ? <ThunderboltOutlined /> : showBatchCompleted ? <CheckCircleOutlined /> : <ThunderboltOutlined />}
              onClick={() => setIsBatchModalOpen(true)}
              className={`btn-ai-batch-grade ${!isBatchRunning && showBatchCompleted ? 'is-completed' : ''}`}
              loading={isBatchRunning}
            >
              {isBatchRunning ? `Đang chấm AI... ${completedBatchCount}/${totalBatchCount}` : showBatchCompleted ? 'Đã chấm xong' : `Chấm tự động cả lớp`}
            </Button>
          )
        })()}
        <Dropdown trigger={['click']} menu={{ items: settingsItems }}>
          <button type="button" className="assignment-grading__settings" aria-label="Cài đặt bài tập"><SettingOutlined /></button>
        </Dropdown>
        <div className="assignment-grading__progress"><strong>{gradedCount}/{props.data.students.length} đã chấm</strong><div><span style={{ width: `${completion}%` }} /></div><small>{props.data.students.length - gradedCount} bài cần xử lý</small></div>
      </div>
    </header>

    <div className="assignment-grading__layout">
      <aside className="assignment-grading__students">
        <div className="assignment-grading__students-head"><h2>Học sinh</h2><label><SearchOutlined /><input value={props.search} onChange={(event) => props.onSearchChange(event.target.value)} placeholder="Tìm học sinh..." /></label><div><button type="button" className={props.filter === 'all' ? 'is-active' : ''} onClick={() => props.onFilterChange('all')}>Tất cả</button><button type="button" className={props.filter === 'needs_grading' ? 'is-active is-warning' : 'is-warning'} onClick={() => props.onFilterChange('needs_grading')}>Cần chấm</button></div></div>
        <div className="assignment-grading__student-list">{props.visibleStudents.length === 0
          ? <p className="assignment-grading__student-list-empty">Chưa có bài nộp</p>
          : props.visibleStudents.map((student) => <button type="button" key={student.studentId} className={student.studentId === selectedStudent?.studentId ? 'is-active' : ''} onClick={() => props.onSelectStudent(student.studentId)}><span style={{ background: student.color }}>{student.initials}</span><div><strong>{student.name}</strong><small>Nộp: {student.submittedAt}</small></div><em className={`is-${student.status}`}>{statusLabel(student)}</em></button>)}</div>
      </aside>

      <section className="assignment-grading__work">
        <header>
          <span className={selectedStudent ? undefined : 'assignment-grading__placeholder-avatar'} style={{ background: selectedStudent?.color ?? '#9aa8b8' }}>{selectedStudent?.initials ?? '—'}</span>
          <div>
            <h2>{selectedStudent?.name ?? 'Chưa có bài làm để chấm'}</h2>
            <p>{selectedStudent ? <>Nộp: {selectedStudent.submittedAt}{selectedStudent.status === 'late' && <b>Nộp muộn</b>}</> : 'Chọn học sinh đã nộp để chấm bài.'}</p>
          </div>
          {selectedStudent ? <button
            type="button"
            className="review-violation-badge review-violation-badge--clickable"
            onClick={() => setIsViolationModalOpen(true)}
            aria-label="Xem chi tiết vi phạm"
            style={{ marginLeft: 16, marginTop: 0 }}
          >
            ⚠️ Vi phạm: {selectedStudent.violationCount ?? 0} lần
          </button> : null}
          <nav><button type="button" disabled={!props.hasPrevious} onClick={() => props.onNavigateStudent(-1)} aria-label="Học sinh trước"><LeftOutlined /></button><button type="button" disabled={!props.hasNext} onClick={() => props.onNavigateStudent(1)} aria-label="Học sinh sau"><RightOutlined /></button></nav>
        </header>
        <div className="assignment-grading__questions">{props.data.questions.map((question, index) => {
          const answer = answerByQuestionId.get(question.questionId)
          const qType = String(question.type || '').toLowerCase()

          if (qType === 'multiple_choice') {
            const hasSelection = Boolean(answer?.selectedOptionLabel)
            const correct = hasSelection && answer?.selectedOptionLabel === question.correctOptionLabel
            return <article key={question.questionId}><div className="assignment-grading__question-head"><div><strong>Câu {index + 1}</strong><span>Trắc nghiệm</span></div>{hasSelection ? <em className={correct ? 'is-correct' : 'is-wrong'}>{correct ? `${formatPoints(question.score)} điểm` : 'Sai'}</em> : null}</div><AssignmentRichContent content={question.content} figureUrls={props.data.figureUrls} figurePreviewUrls={props.data.figurePreviewUrls} /><div className="assignment-grading__options">{question.options?.map((option) => <div key={option.label} className={hasSelection && answer?.selectedOptionLabel === option.label ? (correct ? 'is-correct' : 'is-wrong') : ''}><b>{option.label}</b><AssignmentRichContent content={option.content} figureUrls={props.data.figureUrls} figurePreviewUrls={props.data.figurePreviewUrls} /></div>)}</div><p className="assignment-grading__correct-answer">Đáp án đúng: <b>{question.correctOptionLabel}</b></p></article>
          }

          // Essay question — render with AI grading card
          const essayAnswer = answer ?? {
            questionId: question.questionId,
            score: null,
            comment: '',
            text: '',
            attachments: [],
          }
          const imageAttachments = (essayAnswer.attachments ?? []).filter((item) => item.kind === 'images')
          return (
            <EssayQuestionAiGradingCard
              key={question.questionId}
              question={{
                questionId: question.questionId,
                content: question.content,
                score: question.score,
                type: 'essay',
              }}
              answer={{
                questionId: essayAnswer.questionId,
                score: essayAnswer.score,
                comment: essayAnswer.comment ?? '',
                text: essayAnswer.text ?? '',
                attachments: (essayAnswer.attachments ?? []).map((a) => ({
                  attachmentId: a.attachmentId,
                  title: a.title,
                  kind: a.kind as any,
                  pageCount: a.pageCount,
                  imageUrls: a.imageUrls,
                  pdfUrl: (a as any).pdfUrl,
                  description: a.description,
                })),
                aiResult: (essayAnswer as any).aiResult,
                aiFeedbackJson: (essayAnswer as any).aiFeedbackJson,
                aiSuggestedScore: (essayAnswer as any).aiSuggestedScore,
                gradingStatus: (essayAnswer as any).gradingStatus,
              }}
              questionIndex={index}
              attemptId={selectedStudent?.attemptId}
              assignmentId={props.data.assignmentId}
              sessionTitle={props.data.title}
              onScoreChange={(score) => props.onAnswerChange(question.questionId, { score })}
              onCommentChange={(comment) => props.onAnswerChange(question.questionId, { comment })}
              onAnswerChange={(changes) => props.onAnswerChange(question.questionId, changes as any)}
              onOpenAttachment={(attachment, pageIndex) => setOpenedAttachment({ attachment, questionId: question.questionId, pageIndex, imageAttachments })}
              onOpenDocx={(attachment) => setOpenedDocx({ attachment, questionId: question.questionId })}
            />
          )
        })}</div>
      </section>

      <aside className="assignment-grading__score-panel">
        <h2>Tổng điểm</h2>
        {selectedStudent?.saveState && selectedStudent.saveState !== 'idle' ? <p className={`assignment-grading__save-state is-${selectedStudent.saveState}`}>{saveStateLabel(selectedStudent.saveState)}</p> : null}
        {selectedStudent && selectedStudent.finalScore == null ? <p className="assignment-grading__pending-hint">Tạm tính · còn câu tự luận chưa chấm</p> : null}
        <div className="assignment-grading__total">{formatPoints(displayedTotal)}<small>/ {formatPoints(props.data.totalScore)} điểm</small></div>
        <dl><div><dt>Trắc nghiệm</dt><dd>{formatPoints(mcScore)}/{formatPoints(mcMax || 0)}</dd></div><div><dt>Tự luận</dt><dd>{showEssayScore ? formatPoints(essayScore) : '—'}/{formatPoints(essayMax || 0)}</dd></div></dl>
        <label>Nhận xét chung<textarea disabled={gradingLocked} value={selectedStudent?.generalComment ?? ''} onChange={(event) => props.onGeneralCommentChange(event.target.value)} placeholder="Nhận xét cho học sinh..." /></label>
        <button type="button" disabled={gradingLocked} onClick={props.onGradeAndNext}>Chấm &amp; tiếp theo <RightOutlined /></button>
      </aside>
    </div>

    <SubmissionAnnotationWorkspace
      open={openedAttachment !== null}
      attachment={openedAttachment?.attachment ?? null}
      imageAttachments={openedAttachment?.imageAttachments}
      initialPageIndex={openedAttachment?.pageIndex}
      score={openedAttachment ? answerByQuestionId.get(openedAttachment.questionId)?.score ?? null : null}
      maxScore={openedAttachment ? props.data.questions.find(question => question.questionId === openedAttachment.questionId)?.score ?? 0 : 0}
      context={{ assignmentId: props.data.assignmentId, studentId: selectedStudent?.studentId ?? '', questionId: openedAttachment?.questionId ?? '', attemptId: selectedStudent?.attemptId }}
      onSaveScore={score => { if (openedAttachment) props.onAnswerChange(openedAttachment.questionId, { score }) }}
      onClose={() => setOpenedAttachment(null)}
    />
    {openedDocx && selectedStudent ? <Suspense fallback={null}><DocxSubmissionPreview open fileName={openedDocx.attachment.title} attachmentId={openedDocx.attachment.attachmentId} attemptId={selectedStudent.attemptId} context={{ assignmentId: props.data.assignmentId, studentId: selectedStudent.studentId, questionId: openedDocx.questionId, attemptId: selectedStudent.attemptId }} score={answerByQuestionId.get(openedDocx.questionId)?.score ?? null} maxScore={props.data.questions.find(question => question.questionId === openedDocx.questionId)?.score ?? 0} onSaveScore={next => props.onAnswerChange(openedDocx.questionId, { score: next })} onClose={() => setOpenedDocx(null)} /></Suspense> : null}
    {selectedStudent ? <AttemptViolationDetailModal
      open={isViolationModalOpen}
      onClose={() => setIsViolationModalOpen(false)}
      studentName={selectedStudent.name}
      examTitle={props.data.title}
      violationCount={selectedStudent.violationCount ?? 0}
      attemptId={selectedStudent.attemptId}
      assignmentId={props.data.assignmentId}
    /> : null}

    <BatchAiGradingModal
      open={isBatchModalOpen}
      submissionCount={props.data.students.length}
      essayQuestionCount={essayCount}
      loading={isBatchRunning}
      onCancel={() => setIsBatchModalOpen(false)}
      onStart={() => { void startBatchJob() }}
    />
  </main>
}
