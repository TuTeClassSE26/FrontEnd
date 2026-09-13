import { ArrowLeftOutlined, DeleteOutlined, LeftOutlined, RightOutlined, SearchOutlined, SettingOutlined, UndoOutlined } from '@ant-design/icons'
import { Dropdown, InputNumber, type MenuProps } from 'antd'
import { FileImageOutlined, FilePdfOutlined, FormOutlined } from '@ant-design/icons'
import { DocxSubmissionPreview, SubmissionAnnotationWorkspace, type SubmissionAttachment } from '@/features/grading'
import { AttemptViolationDetailModal } from '@/features/submissions'
import { Suspense, useEffect, useState } from 'react'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import type { AssignmentGradingAnswer, AssignmentGradingMockData, AssignmentGradingStudent } from '../../../types/assignmentGrading.types'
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
}

function totalScore(student: AssignmentGradingStudent) {
  return student.answers.reduce((total, answer) => total + (answer.score ?? 0), 0)
}

function statusLabel(student: AssignmentGradingStudent) {
  if (student.status === 'needs_grading') return 'Cần chấm'
  if (student.status === 'late') return 'Nộp muộn'
  return `${totalScore(student).toFixed(1)} điểm`
}

function attachmentIcon(kind: SubmissionAttachment['kind']) {
  if (kind === 'pdf') return <FilePdfOutlined />
  if (kind === 'docx_images' || kind === 'docx_preview') return <FormOutlined />
  return <FileImageOutlined />
}

export function AssignmentGradingScreen(props: AssignmentGradingScreenProps) {
  const [openedAttachment, setOpenedAttachment] = useState<{ attachment: SubmissionAttachment; questionId: string; pageIndex: number } | null>(null)
  const [openedDocx, setOpenedDocx] = useState<{ attachment: SubmissionAttachment; questionId: string } | null>(null)
  const [isViolationModalOpen, setIsViolationModalOpen] = useState(false)
  useEffect(() => { setOpenedAttachment(null); setOpenedDocx(null); setIsViolationModalOpen(false) }, [props.selectedStudent.studentId])
  const gradedCount = props.data.students.filter((student) => student.status === 'graded').length
  const completion = props.data.students.length ? Math.round((gradedCount / props.data.students.length) * 100) : 0
  const answerByQuestionId = new Map(props.selectedStudent.answers.map((answer) => [answer.questionId, answer]))
  const mcScore = props.data.questions.filter((question) => question.type === 'multiple_choice').reduce((sum, question) => sum + (answerByQuestionId.get(question.questionId)?.score ?? 0), 0)
  const essayScore = props.data.questions.filter((question) => question.type === 'essay').reduce((sum, question) => sum + (answerByQuestionId.get(question.questionId)?.score ?? 0), 0)
  const settingsItems: MenuProps['items'] = [{
    key: props.isSoftDeleted ? 'restore' : 'delete',
    icon: props.isSoftDeleted ? <UndoOutlined /> : <DeleteOutlined />,
    danger: !props.isSoftDeleted,
    label: props.isSoftDeleted ? 'Khôi phục' : 'Xóa',
    onClick: props.isSoftDeleted ? props.onRestore : props.onSoftDelete,
  }]

  return <main className="assignment-grading">
    <header className="assignment-grading__top">
      <div className="assignment-grading__title-wrap">
        <button type="button" className="assignment-grading__back" onClick={props.onBack} aria-label="Quay lại bài tập"><ArrowLeftOutlined /></button>
        <div><h1>{props.data.title}</h1><p>{props.data.className} · Hạn nộp: {new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(props.data.deadline))}</p></div>
      </div>
      <div className="assignment-grading__top-actions"><Dropdown trigger={['click']} menu={{ items: settingsItems }}><button type="button" className="assignment-grading__settings" aria-label="Cài đặt bài tập"><SettingOutlined /></button></Dropdown><div className="assignment-grading__progress"><strong>{gradedCount}/{props.data.students.length} đã chấm</strong><div><span style={{ width: `${completion}%` }} /></div><small>{props.data.students.length - gradedCount} bài cần xử lý</small></div></div>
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
            return <article key={question.questionId}><div className="assignment-grading__question-head"><div><strong>Câu {index + 1}</strong><span>Trắc nghiệm</span></div><em className={correct ? 'is-correct' : 'is-wrong'}>{correct ? `${question.score} điểm` : 'Sai'}</em></div><AssignmentRichContent content={question.content} /><div className="assignment-grading__options">{question.options?.map((option) => <div key={option.label} className={answer.selectedOptionLabel === option.label ? (correct ? 'is-correct' : 'is-wrong') : ''}><b>{option.label}</b><AssignmentRichContent content={option.content} /></div>)}</div><p className="assignment-grading__correct-answer">Đáp án đúng: <b>{question.correctOptionLabel}</b></p></article>
          }
          return <article key={question.questionId}><div className="assignment-grading__question-head"><div><strong>Câu {index + 1}</strong><span className="is-essay">Tự luận</span></div>{answer.score !== null && <em className="is-correct">{answer.score}/{question.score} điểm</em>}</div><AssignmentRichContent content={question.content} /><div className="assignment-grading__essay-answer"><AssignmentRichContent content={answer.text ?? ''} />{answer.attachments?.length ? <div className="assignment-grading__attachments"><strong>Tệp học sinh đã nộp</strong>{answer.attachments.map(attachment => attachment.kind === 'docx_preview'
            ? <button type="button" key={attachment.attachmentId} aria-label="Xem DOCX hỗn hợp" onClick={() => setOpenedDocx({ attachment, questionId: question.questionId })}>{attachmentIcon(attachment.kind)}<span><b>{attachment.title}</b><small>DOCX hỗn hợp</small></span><em>Xem</em></button>
            : <div className="assignment-grading__attachment" key={attachment.attachmentId}><div><span>{attachmentIcon(attachment.kind)}</span><b>{attachment.title}</b><small>{attachment.description}</small></div><div className="assignment-grading__attachment-pages">{Array.from({ length: attachment.pageCount }, (_, pageIndex) => <button type="button" key={pageIndex} onClick={() => setOpenedAttachment({ attachment, questionId: question.questionId, pageIndex })}>{attachment.kind === 'pdf' ? <FilePdfOutlined /> : <img src={attachment.imageUrls?.[pageIndex]} alt={`${attachment.title} ảnh ${pageIndex + 1}`} />}<small>{attachment.kind === 'pdf' ? `Trang ${pageIndex + 1}` : `Ảnh ${pageIndex + 1}`}</small></button>)}</div></div>)}</div> : null}</div><div className="assignment-grading__score"><label>Điểm</label><InputNumber min={0} max={question.score} step={0.5} value={answer.score ?? undefined} onChange={(value) => props.onAnswerChange(question.questionId, { score: typeof value === 'number' ? value : null })} /><span>/ {question.score}</span></div><textarea value={answer.comment} onChange={(event) => props.onAnswerChange(question.questionId, { comment: event.target.value })} placeholder="Nhận xét cho câu này..." /></article>
        })}</div>
      </section>

      <aside className="assignment-grading__score-panel"><h2>Tổng điểm</h2><div className="assignment-grading__total">{totalScore(props.selectedStudent).toFixed(1)}<small>/ {props.data.totalScore} điểm</small></div><dl><div><dt>Trắc nghiệm</dt><dd>{mcScore}/2</dd></div><div><dt>Tự luận</dt><dd>{essayScore || '—'}/8</dd></div></dl><label>Nhận xét chung<textarea value={props.selectedStudent.generalComment} onChange={(event) => props.onGeneralCommentChange(event.target.value)} placeholder="Nhận xét cho học sinh..." /></label><button type="button" onClick={props.onGradeAndNext}>Chấm &amp; tiếp theo <RightOutlined /></button></aside>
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
  </main>
}
