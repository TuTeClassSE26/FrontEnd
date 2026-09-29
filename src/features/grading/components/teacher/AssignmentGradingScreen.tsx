import { ArrowLeftOutlined, DeleteOutlined, LeftOutlined, RightOutlined, SearchOutlined, SettingOutlined, UndoOutlined } from '@ant-design/icons'
import { Dropdown, InputNumber, type MenuProps } from 'antd'
import { FilePdfOutlined, FormOutlined } from '@ant-design/icons'
import { lazy, Suspense, useEffect, useState } from 'react'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { AttemptViolationDetailModal } from '@/features/submissions'
import type { TeacherGradingAnswer, TeacherGradingStudent, TeacherGradingViewData } from '../../types/teacherGrading.types'
import { SubmissionAnnotationWorkspace } from '../annotation/SubmissionAnnotationWorkspace'
import type { SubmissionAttachment } from '../../types/submissionAnnotation.types'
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

export function AssignmentGradingScreen(props: AssignmentGradingScreenProps) {
  const [openedAttachment, setOpenedAttachment] = useState<{ attachment: SubmissionAttachment; questionId: string; pageIndex: number; imageAttachments?: SubmissionAttachment[] } | null>(null)
  const [openedDocx, setOpenedDocx] = useState<{ attachment: SubmissionAttachment; questionId: string } | null>(null)
  const [isViolationModalOpen, setIsViolationModalOpen] = useState(false)
  const selectedStudent = props.selectedStudent
  const gradingLocked = !selectedStudent
  useEffect(() => {
    setOpenedAttachment(null)
    setOpenedDocx(null)
    setIsViolationModalOpen(false)
  }, [selectedStudent?.studentId])

  const gradedCount = props.data.students.filter((student) => student.status === 'graded').length
  const completion = props.data.students.length ? Math.round((gradedCount / props.data.students.length) * 100) : 0
  const answerByQuestionId = new Map((selectedStudent?.answers ?? []).map((answer) => [answer.questionId, answer]))
  const mcScore = selectedStudent?.mcqEarned
    ?? props.data.questions.filter((question) => question.type === 'multiple_choice').reduce((sum, question) => sum + (answerByQuestionId.get(question.questionId)?.score ?? 0), 0)
  const essayAnswers = props.data.questions.filter((question) => question.type === 'essay')
  const essayScore = essayAnswers.reduce((sum, question) => sum + (answerByQuestionId.get(question.questionId)?.score ?? 0), 0)
  const mcMax = selectedStudent?.mcqMax || props.data.questions.filter((question) => question.type === 'multiple_choice').reduce((sum, question) => sum + question.score, 0)
  const essayMax = selectedStudent?.essayMax || essayAnswers.reduce((sum, question) => sum + question.score, 0)
  const showEssayScore = essayAnswers.some((question) => answerByQuestionId.get(question.questionId)?.score != null)
  const displayedTotal = selectedStudent?.finalScore ?? selectedStudent?.subtotal ?? 0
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
      <div className="assignment-grading__top-actions"><Dropdown trigger={['click']} menu={{ items: settingsItems }}><button type="button" className="assignment-grading__settings" aria-label="Cài đặt bài tập"><SettingOutlined /></button></Dropdown><div className="assignment-grading__progress"><strong>{gradedCount}/{props.data.students.length} đã chấm</strong><div><span style={{ width: `${completion}%` }} /></div><small>{props.data.students.length - gradedCount} bài cần xử lý</small></div></div>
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
          if (question.type === 'multiple_choice') {
            const hasSelection = Boolean(answer?.selectedOptionLabel)
            const correct = hasSelection && answer?.selectedOptionLabel === question.correctOptionLabel
            return <article key={question.questionId}><div className="assignment-grading__question-head"><div><strong>Câu {index + 1}</strong><span>Trắc nghiệm</span></div>{hasSelection ? <em className={correct ? 'is-correct' : 'is-wrong'}>{correct ? `${formatPoints(question.score)} điểm` : 'Sai'}</em> : null}</div><AssignmentRichContent content={question.content} figureUrls={props.data.figureUrls} figurePreviewUrls={props.data.figurePreviewUrls} /><div className="assignment-grading__options">{question.options?.map((option) => <div key={option.label} className={hasSelection && answer?.selectedOptionLabel === option.label ? (correct ? 'is-correct' : 'is-wrong') : ''}><b>{option.label}</b><AssignmentRichContent content={option.content} figureUrls={props.data.figureUrls} figurePreviewUrls={props.data.figurePreviewUrls} /></div>)}</div><p className="assignment-grading__correct-answer">Đáp án đúng: <b>{question.correctOptionLabel}</b></p></article>
          }
          return (() => {
            const imageAttachments = (answer?.attachments ?? []).filter((item) => item.kind === 'images')
            const imageNumberById = new Map(imageAttachments.map((item, imageIndex) => [item.attachmentId, imageIndex + 1]))
            return <article key={question.questionId}><div className="assignment-grading__question-head"><div><strong>Câu {index + 1}</strong><span className="is-essay">Tự luận</span></div>{answer?.score != null && <em className="is-correct">{formatPoints(answer.score)}/{formatPoints(question.score)} điểm</em>}</div><AssignmentRichContent content={question.content} figureUrls={props.data.figureUrls} figurePreviewUrls={props.data.figurePreviewUrls} /><div className="assignment-grading__essay-answer"><AssignmentRichContent content={answer?.text ?? ''} figureUrls={props.data.figureUrls} figurePreviewUrls={props.data.figurePreviewUrls} />{answer?.attachments?.length ? <div className="assignment-grading__attachments"><strong>Tệp học sinh đã nộp</strong><div className="assignment-grading__attachment-row">{answer.attachments.map(attachment => attachment.kind === 'docx_preview'
            ? <button type="button" key={attachment.attachmentId} className="assignment-grading__attachment is-docx" aria-label={`Xem ${attachment.title}`} onClick={() => setOpenedDocx({ attachment, questionId: question.questionId })}><span className="assignment-grading__attachment-thumb is-docx-badge" aria-hidden><FormOutlined /></span><b title={attachment.title}>{attachment.title}</b><small>DOCX hỗn hợp</small></button>
            : attachment.kind === 'images'
              ? <button type="button" className="assignment-grading__attachment is-image" key={attachment.attachmentId} aria-label={`Xem ${attachment.title}`} onClick={() => setOpenedAttachment({ attachment, questionId: question.questionId, pageIndex: 0, imageAttachments })}><span className="assignment-grading__attachment-thumb" aria-hidden><img src={attachment.imageUrls?.[0]} alt="" /></span><b title={attachment.title}>{`Ảnh ${imageNumberById.get(attachment.attachmentId)}`}</b><small>{attachment.title}</small></button>
              : <button type="button" className="assignment-grading__attachment is-pdf" key={attachment.attachmentId} aria-label={`Xem ${attachment.title}`} onClick={() => setOpenedAttachment({ attachment, questionId: question.questionId, pageIndex: 0 })}><span className="assignment-grading__attachment-thumb" aria-hidden><FilePdfOutlined /></span><b title={attachment.title}>{attachment.title}</b><small>{attachment.description}</small></button>)}</div></div> : null}</div><div className="assignment-grading__score"><label>Điểm</label><InputNumber min={0} max={question.score} step={0.1} disabled={gradingLocked} value={answer?.score ?? undefined} onChange={(value) => props.onAnswerChange(question.questionId, { score: typeof value === 'number' ? value : null })} /><span>/ {formatPoints(question.score)}</span></div><textarea disabled={gradingLocked} value={answer?.comment ?? ''} onChange={(event) => props.onAnswerChange(question.questionId, { comment: event.target.value })} placeholder="Nhận xét cho câu này..." /></article>
          })()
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
  </main>
}
