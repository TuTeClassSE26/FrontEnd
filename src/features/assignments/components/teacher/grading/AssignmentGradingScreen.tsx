import { ArrowLeftOutlined, DeleteOutlined, LeftOutlined, RightOutlined, SearchOutlined, SettingOutlined, ThunderboltOutlined, UndoOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { Button, Dropdown, Input, Modal, Space, type MenuProps, message } from 'antd'
import {
  DocxSubmissionPreview,
  EssayQuestionAiGradingCard,
  SubmissionAnnotationWorkspace,
  getBatchJobStatusApi,
  startBatchGradeJobApi,
  type SubmissionAttachment,
} from '@/features/grading'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { AttemptViolationDetailModal } from '@/features/submissions'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import type { AssignmentGradingAnswer, AssignmentGradingMockData, AssignmentGradingStudent } from '../../../types/assignmentGrading.types'
import { startAppHub, subscribeEssayBatchCompleted } from '@/shared/services/realtime/appHubConnection'
import './assignment-grading.css'

interface AssignmentGradingScreenProps {
  data: AssignmentGradingMockData
  selectedStudent: AssignmentGradingStudent
  visibleStudents: AssignmentGradingStudent[]
  filter: 'all' | 'needs_grading'
  search: string
  hasPrevious: boolean
  hasNext: boolean
  onBack: () => void
  onSearchChange: (value: string) => void
  onFilterChange: (value: 'all' | 'needs_grading') => void
  onSelectStudent: (studentId: string) => void
  onNavigateStudent: (direction: -1 | 1) => void
  onAnswerChange: (questionId: string, changes: Partial<AssignmentGradingAnswer>) => void
  onGeneralCommentChange: (value: string) => void
  onGradeAndNext: () => void
  isSoftDeleted: boolean
  onSoftDelete: () => void
  onRestore: () => void
  onUnpublish: () => void
  onRefreshData?: (silent?: boolean) => void
}

function totalScore(student: AssignmentGradingStudent) {
  return student.answers.reduce((total, answer) => total + (answer.score ?? 0), 0)
}

/** Avoid float noise like 9.1000000000000001 when summing question scores. */
function formatPoints(value: number) {
  return (Math.round(value * 100) / 100).toFixed(1).replace(/\.0$/, '')
}

function statusLabel(student: AssignmentGradingStudent) {
  if (student.status === 'needs_grading') return 'Cần chấm'
  if (student.status === 'late') return 'Nộp muộn'
  return `${formatPoints(totalScore(student))} điểm`
}

export function AssignmentGradingScreen(props: AssignmentGradingScreenProps) {
  const [openedAttachment, setOpenedAttachment] = useState<{ attachment: SubmissionAttachment; questionId: string; pageIndex: number } | null>(null)
  const [openedDocx, setOpenedDocx] = useState<{ attachment: SubmissionAttachment; questionId: string } | null>(null)
  const [isViolationModalOpen, setIsViolationModalOpen] = useState(false)
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false)
  const [isBatchRunning, setIsBatchRunning] = useState(false)
  const [isBatchCompleted, setIsBatchCompleted] = useState(false)
  const [batchProgress, setBatchProgress] = useState(0)

  useEffect(() => { setOpenedAttachment(null); setOpenedDocx(null); setIsViolationModalOpen(false) }, [props.selectedStudent.studentId])

  // SignalR Event Listener for Batch Essay Grading (RabbitMQ -> C# Backend -> SignalR Hub -> React FE)
  useEffect(() => {
    void startAppHub()
    const unsub = subscribeEssayBatchCompleted((payload) => {
      const pAssignmentId = payload.assignmentId || (payload as any).assignment_id || (payload as any).AssignmentId
      if (pAssignmentId && pAssignmentId !== props.data.assignmentId) return

      setIsBatchRunning(false)
      setIsBatchCompleted(true)
      if (props.onRefreshData) {
        props.onRefreshData(true)
      }
    })

    return () => {
      unsub()
    }
  }, [props.data.assignmentId, props.onRefreshData])
  const gradedCount = props.data.students.filter((student) => student.status === 'graded').length
  const completion = props.data.students.length ? Math.round((gradedCount / props.data.students.length) * 100) : 0
  const answerByQuestionId = new Map(props.selectedStudent.answers.map((answer) => [answer.questionId, answer]))
  const mcScore = props.data.questions.filter((question) => question.type === 'multiple_choice').reduce((sum, question) => sum + (answerByQuestionId.get(question.questionId)?.score ?? 0), 0)
  const essayAnswers = props.data.questions.filter((question) => question.type === 'essay')
  const essayScore = essayAnswers.reduce((sum, question) => sum + (answerByQuestionId.get(question.questionId)?.score ?? 0), 0)
  const mcMax = props.data.questions.filter((question) => question.type === 'multiple_choice').reduce((sum, question) => sum + question.score, 0)
  const essayMax = essayAnswers.reduce((sum, question) => sum + question.score, 0)
  const essayGraded = essayAnswers.some((question) => answerByQuestionId.get(question.questionId)?.score != null)
  const essayCount = essayAnswers.length

  const isAllAiGraded = useMemo(() => {
    if (!props.data.students.length) return false
    const essayQuestions = props.data.questions.filter((q) => q.type === 'essay')
    if (!essayQuestions.length) return false

    return props.data.students.every((student) => {
      return essayQuestions.every((q) => {
        const answer = student.answers.find((a) => a.questionId === q.questionId)
        return Boolean(answer && (answer.score != null || answer.aiSuggestedScore != null || answer.aiFeedbackJson))
      })
    })
  }, [props.data])

  const showBatchCompleted = isBatchCompleted || isAllAiGraded

  const startBatchJob = async () => {
    setIsBatchRunning(true)
    setIsBatchCompleted(false)
    setIsBatchModalOpen(false)
    setBatchProgress(0)
    message.info(`Đã gửi ${props.data.students.length} bài nộp vào hàng đợi chấm bài tự động. Tiến trình đang xử lý...`)

    try {
      const jobRes = await startBatchGradeJobApi(props.data.assignmentId)
      const jobId = jobRes.jobId
      const total = jobRes.totalCount || props.data.students.length

      let finished = false
      let attempts = 0
      const maxAttempts = 120

      while (!finished && attempts < maxAttempts) {
        attempts++
        await new Promise((resolve) => setTimeout(resolve, 2000))

        try {
          const statusRes = await getBatchJobStatusApi(jobId, props.data.assignmentId)
          const completed = statusRes.completedCount ?? (statusRes as any).CompletedCount ?? 0
          const statusUpper = String(statusRes.status || (statusRes as any).state || (statusRes as any).Status || '').toUpperCase()
          setBatchProgress(completed)

          if (completed > 0) {
            props.onRefreshData?.(true)
          }

          const isDone = statusUpper === 'COMPLETED' || statusUpper === 'SUCCESS' || statusUpper === 'FINISHED' || statusUpper === 'DONE' || Boolean((statusRes as any).isCompleted) || (completed >= total && total > 0)
          const isFailed = statusUpper === 'FAILED' || statusUpper === 'ERROR'

          if (isDone) {
            finished = true
            setIsBatchRunning(false)
            setIsBatchCompleted(true)
            message.success(`Hoàn tất chấm hàng loạt bằng AI cho ${total} bài nộp!`)
            props.onRefreshData?.(true)
          } else if (isFailed) {
            finished = true
            setIsBatchRunning(false)
            message.error('Quá trình chấm tự động cả lớp gặp sự cố.')
          }
        } catch {
          // Ignore transient polling error
        }
      }

      if (!finished) {
        setIsBatchRunning(false)
        message.warning('Tiến trình chấm bài đang tiếp tục chạy ngầm. Bạn có thể tải lại trang sau ít phút.')
      }
    } catch (err) {
      setIsBatchRunning(false)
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
        <div><h1>{props.data.title}</h1><p>{props.data.className} · Hạn nộp: {new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(props.data.deadline))}</p></div>
      </div>
      <div className="assignment-grading__top-actions">
        <Button
          type="primary"
          icon={showBatchCompleted ? <CheckCircleOutlined /> : <ThunderboltOutlined />}
          onClick={() => setIsBatchModalOpen(true)}
          className={`btn-ai-batch-grade ${showBatchCompleted ? 'is-completed' : ''}`}
          loading={isBatchRunning}
        >
          {isBatchRunning ? `Đang chấm... ${batchProgress}/${props.data.students.length}` : showBatchCompleted ? 'Đã chấm xong' : `Chấm tự động cả lớp`}
        </Button>

        <Dropdown trigger={['click']} menu={{ items: settingsItems }}>
          <button type="button" className="assignment-grading__settings" aria-label="Cài đặt bài tập"><SettingOutlined /></button>
        </Dropdown>
        <div className="assignment-grading__progress"><strong>{gradedCount}/{props.data.students.length} đã chấm</strong><div><span style={{ width: `${completion}%` }} /></div><small>{props.data.students.length - gradedCount} bài cần xử lý</small></div>
      </div>
    </header>

    <div className="assignment-grading__layout">
      <aside className="assignment-grading__students">
        <div className="assignment-grading__students-head"><h2>Học sinh</h2><label><SearchOutlined /><input value={props.search} onChange={(event) => props.onSearchChange(event.target.value)} placeholder="Tìm học sinh..." /></label><div><button type="button" className={props.filter === 'all' ? 'is-active' : ''} onClick={() => props.onFilterChange('all')}>Tất cả</button><button type="button" className={props.filter === 'needs_grading' ? 'is-active is-warning' : 'is-warning'} onClick={() => props.onFilterChange('needs_grading')}>Cần chấm</button></div></div>
        <div className="assignment-grading__student-list">{props.visibleStudents.map((student) => <button type="button" key={student.studentId} className={student.studentId === props.selectedStudent.studentId ? 'is-active' : ''} onClick={() => props.onSelectStudent(student.studentId)}><span style={{ background: student.color }}>{student.initials}</span><div><strong>{student.name}</strong><small>Nộp: {student.submittedAt}</small></div><em className={`is-${student.status}`}>{statusLabel(student)}</em></button>)}</div>
      </aside>

      <section className="assignment-grading__work">
        <header>
          <span style={{ background: props.selectedStudent.color }}>{props.selectedStudent.initials}</span>
          <div><h2>{props.selectedStudent.name}</h2><p>Nộp: {props.selectedStudent.submittedAt}{props.selectedStudent.status === 'late' && <b>Nộp muộn</b>}</p></div>
          <button
            type="button"
            className="review-violation-badge review-violation-badge--clickable"
            onClick={() => setIsViolationModalOpen(true)}
            aria-label="Xem chi tiết vi phạm"
            style={{ marginLeft: 16, marginTop: 0 }}
          >
            ⚠️ Vi phạm: {props.selectedStudent.violationCount ?? 0} lần
          </button>
          <nav><button type="button" disabled={!props.hasPrevious} onClick={() => props.onNavigateStudent(-1)} aria-label="Học sinh trước"><LeftOutlined /></button><button type="button" disabled={!props.hasNext} onClick={() => props.onNavigateStudent(1)} aria-label="Học sinh sau"><RightOutlined /></button></nav>
        </header>
        <div className="assignment-grading__questions">{props.data.questions.map((question, index) => {
          const answer = answerByQuestionId.get(question.questionId)
          if (!answer) return null
          if (question.type === 'multiple_choice') {
            const correct = answer.selectedOptionLabel === question.correctOptionLabel
            return <article key={question.questionId}><div className="assignment-grading__question-head"><div><strong>Câu {index + 1}</strong><span>Trắc nghiệm</span></div><em className={correct ? 'is-correct' : 'is-wrong'}>{correct ? `${formatPoints(question.score)} điểm` : 'Sai'}</em></div><AssignmentRichContent content={question.content} figureUrls={props.data.figureUrls} figurePreviewUrls={props.data.figurePreviewUrls} /><div className="assignment-grading__options">{question.options?.map((option) => <div key={option.label} className={answer.selectedOptionLabel === option.label ? (correct ? 'is-correct' : 'is-wrong') : ''}><b>{option.label}</b><AssignmentRichContent content={option.content} figureUrls={props.data.figureUrls} figurePreviewUrls={props.data.figurePreviewUrls} /></div>)}</div><p className="assignment-grading__correct-answer">Đáp án đúng: <b>{question.correctOptionLabel}</b></p></article>
          }
          return (
            <EssayQuestionAiGradingCard
              key={question.questionId}
              question={question}
              answer={answer}
              questionIndex={index}
              assignmentId={props.data.assignmentId}
              sessionTitle={props.data.title}
              onScoreChange={(score) => props.onAnswerChange(question.questionId, { score })}
              onCommentChange={(comment) => props.onAnswerChange(question.questionId, { comment })}
              onAnswerChange={(changes) => props.onAnswerChange(question.questionId, changes)}
              onOpenAttachment={(attachment, pageIndex) => setOpenedAttachment({ attachment, questionId: question.questionId, pageIndex })}
              onOpenDocx={(attachment) => setOpenedDocx({ attachment, questionId: question.questionId })}
            />
          )
        })}</div>
      </section>

      <aside className="assignment-grading__score-panel"><h2>Tổng điểm</h2><div className="assignment-grading__total">{formatPoints(totalScore(props.selectedStudent))}<small>/ {formatPoints(props.data.totalScore)} điểm</small></div><dl><div><dt>Trắc nghiệm</dt><dd>{formatPoints(mcScore)}/{formatPoints(mcMax || 0)}</dd></div><div><dt>Tự luận</dt><dd>{essayGraded ? formatPoints(essayScore) : '—'}/{formatPoints(essayMax || 0)}</dd></div></dl><label>Nhận xét chung<Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }} value={props.selectedStudent.generalComment} onChange={(event) => props.onGeneralCommentChange(event.target.value)} placeholder="Nhận xét cho học sinh..." /></label><button type="button" onClick={props.onGradeAndNext}>Chấm &amp; tiếp theo <RightOutlined /></button></aside>
    </div><SubmissionAnnotationWorkspace open={openedAttachment !== null} attachment={openedAttachment?.attachment ?? null} initialPageIndex={openedAttachment?.pageIndex} score={openedAttachment ? answerByQuestionId.get(openedAttachment.questionId)?.score ?? null : null} maxScore={openedAttachment ? props.data.questions.find(question => question.questionId === openedAttachment.questionId)?.score ?? 0 : 0} context={{ assignmentId: props.data.assignmentId, studentId: props.selectedStudent.studentId, questionId: openedAttachment?.questionId ?? '' }} onSaveScore={score => { if (openedAttachment) props.onAnswerChange(openedAttachment.questionId, { score }) }} onClose={() => setOpenedAttachment(null)} />
    {openedDocx && <Suspense fallback={null}><DocxSubmissionPreview open fileName={openedDocx.attachment.title} attachmentId={openedDocx.attachment.attachmentId} context={{ assignmentId: props.data.assignmentId, studentId: props.selectedStudent.studentId, questionId: openedDocx.questionId }} onClose={() => setOpenedDocx(null)} /></Suspense>}
    <AttemptViolationDetailModal
      open={isViolationModalOpen}
      onClose={() => setIsViolationModalOpen(false)}
      studentName={props.selectedStudent.name}
      examTitle={props.data.title}
      violationCount={props.selectedStudent.violationCount ?? 0}
      attemptId={props.selectedStudent.attemptId}
      assignmentId={props.data.assignmentId}
    />

    <Modal
      title={
        <Space style={{ color: '#6d28d9', fontSize: 16, width: '100%', justifyContent: 'center' }}>
          <strong>Chấm tự động cả lớp</strong>
        </Space>
      }
      open={isBatchModalOpen}
      onCancel={() => setIsBatchModalOpen(false)}
      footer={
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Button type="primary" icon={<ThunderboltOutlined />} onClick={startBatchJob} style={{ background: '#6d28d9', borderColor: '#6d28d9', padding: '0 24px' }}>
            Bắt đầu
          </Button>
        </div>
      }
      width={400}
      centered
    >
      <div style={{ margin: '16px 0 8px 0' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, background: '#faf5ff', padding: '16px 12px', borderRadius: 10, border: '1px solid #e9d5ff' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>Số bài nộp</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#6d28d9' }}>{props.data.students.length} học sinh</div>
          </div>
          <div style={{ textAlign: 'center', borderLeft: '1px solid #e9d5ff' }}>
            <div style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>Câu tự luận</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#0284c7' }}>{essayCount} câu/bài</div>
          </div>
        </div>
      </div>
    </Modal>
  </main>
}
