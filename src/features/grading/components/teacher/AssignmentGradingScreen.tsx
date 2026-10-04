import { AttemptViolationDetailModal } from '@/features/submissions'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  LeftOutlined,
  RightOutlined,
  SearchOutlined,
  SettingOutlined,
  ThunderboltOutlined,
  UndoOutlined, WarningOutlined
} from '@ant-design/icons'
import { Alert, Button, Dropdown, Input, type MenuProps } from 'antd'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useBatchAiGrading } from '../../hooks/useBatchAiGrading'
import type { SubmissionAttachment } from '../../types/submissionAnnotation.types'
import type { TeacherGradingAnswer, TeacherGradingStudent, TeacherGradingViewData } from '../../types/teacherGrading.types'
import { EssayQuestionAiGradingCard, normalizeAiResult } from '../ai-grading/EssayQuestionAiGradingCard'
import { SubmissionAnnotationWorkspace } from '../annotation/SubmissionAnnotationWorkspace'
import { ResizableGradingLayout } from './ResizableGradingLayout'


import { BatchAiGradingModal } from './BatchAiGradingModal'
import './assignment-grading.css'

const DocxSubmissionPreview=lazy(async () => {
  const module=await import('../docx-preview/DocxSubmissionPreview')
  return { default: module.DocxSubmissionPreview }
})

interface AssignmentGradingScreenProps {
  gradingBusy?: boolean
  onPublishGrades?: () => void
  data: TeacherGradingViewData
  selectedStudent: TeacherGradingStudent|null
  visibleStudents: TeacherGradingStudent[]
  filter: 'all'|'needs_grading'
  search: string
  hasPrevious: boolean
  hasNext: boolean
  onBack: () => void
  onSearchChange: (value: string) => void
  onFilterChange: (value: 'all'|'needs_grading') => void
  onSelectStudent: (studentId: string) => void
  onNavigateStudent: (direction: -1|1) => void
  onAnswerChange: (questionId: string, changes: Partial<TeacherGradingAnswer>) => void
  onGeneralCommentChange: (value: string) => void
  isSoftDeleted: boolean
  onSoftDelete: () => void
  onRestore: () => void
  onUnpublish: () => void
  onRefreshData?: (silent?: boolean) => void
}

function formatPoints(value: number) {
  return Number(value.toFixed(2)).toString()
}

function formatDeadline(deadline: string|null) {
  if(!deadline) return 'Không có hạn nộp'
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(deadline))
}

function statusLabel(student: TeacherGradingStudent) {
  if(student.status==='needs_grading') return 'Cần chấm'
  if(student.status==='late') return 'Nộp muộn'
  if(student.finalScore!=null) return `${formatPoints(student.finalScore)} điểm`
  return `${formatPoints(student.subtotal)} điểm`
}

function saveStateLabel(state: TeacherGradingStudent['saveState']) {
  if(state==='saving') return 'Đang lưu…'
  if(state==='saved') return 'Đã lưu'
  if(state==='error') return 'Lưu thất bại'
  return ''
}


export function AssignmentGradingScreen(props: AssignmentGradingScreenProps) {
  const [openedAttachment, setOpenedAttachment]=useState<{ attachment: SubmissionAttachment; questionId: string; pageIndex: number; imageAttachments?: SubmissionAttachment[] }|null>(null)
  const [openedDocx, setOpenedDocx]=useState<{ attachment: SubmissionAttachment; questionId: string }|null>(null)
  const [isViolationModalOpen, setIsViolationModalOpen]=useState(false)
  const questionsRef=useRef<HTMLDivElement>(null)
  const { isBatchModalOpen, setIsBatchModalOpen, isBatchRunning, batchState, batchError,
    batchProgress, batchTotal, showBatchCompleted, startBatchJob }=useBatchAiGrading(props)

  const selectedStudent=props.selectedStudent
  const gradingLocked=!selectedStudent||props.gradingBusy

  useEffect(() => {
    setOpenedAttachment(null)
    setOpenedDocx(null)
    setIsViolationModalOpen(false)
  }, [selectedStudent?.studentId])

  const answerByQuestionId=new Map((selectedStudent?.answers??[]).map((answer) => [answer.questionId, answer]))
  const mcScore=selectedStudent?.mcqEarned
    ??props.data.questions.filter((question) => question.type==='multiple_choice').reduce((sum, question) => sum+(answerByQuestionId.get(question.questionId)?.score??0), 0)
  const essayQuestions=props.data.questions.filter((question) => question.type==='essay')
  const essayCount=essayQuestions.length
  const essayScore=essayQuestions.reduce((sum, question) => sum+(answerByQuestionId.get(question.questionId)?.score??0), 0)
  const mcMax=selectedStudent?.mcqMax||props.data.questions.filter((question) => question.type==='multiple_choice').reduce((sum, question) => sum+question.score, 0)
  const essayMax=selectedStudent?.essayMax||essayQuestions.reduce((sum, question) => sum+question.score, 0)
  const showEssayScore=essayQuestions.some((question) => answerByQuestionId.get(question.questionId)?.score!=null)
  const displayedTotal=mcScore+essayScore

  const settingsItems: MenuProps['items']=[
    {
      key: 'unpublish',
      icon: <UndoOutlined />,
      label: 'Chỉnh sửa lại đề',
      onClick: props.onUnpublish,
    },
    {
      key: props.isSoftDeleted? 'restore':'delete',
      icon: props.isSoftDeleted? <UndoOutlined />:<DeleteOutlined />,
      danger: !props.isSoftDeleted,
      label: props.isSoftDeleted? 'Khôi phục':'Xóa',
      onClick: props.isSoftDeleted? props.onRestore:props.onSoftDelete,
    },
  ]

  return <main className="assignment-grading">
    <header className="assignment-grading__top">
      <div className="assignment-grading__title-wrap">
        <button type="button" className="assignment-grading__back" onClick={props.onBack} aria-label="Quay lại bài tập"><ArrowLeftOutlined /></button>
        <div className="assignment-grading__title-inline">
          <h1>{props.data.title}</h1>
          <p>{props.data.className} · Hạn nộp: {formatDeadline(props.data.deadline)}</p>
        </div>
      </div>
      <div className="assignment-grading__top-actions">
        {essayCount>0&&(() => {
          const completedBatchCount=batchProgress
          const totalBatchCount=batchTotal
          return (
            <Button
              type="primary"
              icon={isBatchRunning? <ThunderboltOutlined />:showBatchCompleted? <CheckCircleOutlined />:<ThunderboltOutlined />}
              onClick={() => setIsBatchModalOpen(true)}
              className={`btn-ai-batch-grade ${!isBatchRunning&&showBatchCompleted? 'is-completed':''}`}
              loading={isBatchRunning}
              disabled={props.gradingBusy}
            >
              {isBatchRunning? `Đang chấm AI... ${completedBatchCount}/${totalBatchCount} học sinh`:showBatchCompleted? 'Đã chấm xong':`Chấm tự động cả lớp`}
            </Button>
          )
        })()}
        <Dropdown trigger={['click']} menu={{ items: settingsItems }}>
          <button type="button" className="assignment-grading__settings" aria-label="Cài đặt bài tập"><SettingOutlined /></button>
        </Dropdown>
      </div>
    </header>

    {(batchError||batchState==='failed'||batchState==='unknown')&&<Alert showIcon type={batchState==='failed'? 'error':'warning'} title={batchError||(batchState==='unknown'? 'Chưa xác định được kết quả chấm AI. Kết quả hiện có được giữ lại.':'Chấm AI thất bại. Vui lòng thử lại.')} action={<Button onClick={() => { void props.onRefreshData?.(true) }}>Tải lại kết quả</Button>} />}
    <ResizableGradingLayout>
      <aside className="assignment-grading__students">
        <div className="assignment-grading__students-head">
          <label><SearchOutlined />
            <input value={props.search} onChange={(event) => props.onSearchChange(event.target.value)} placeholder="Tìm học sinh..." />
          </label>
          <div><button type="button" className={props.filter==='all'? 'is-active':''} onClick={() => props.onFilterChange('all')}>Tất cả</button>
            <button type="button" className={props.filter==='needs_grading'? 'is-active is-warning':'is-warning'} onClick={() => props.onFilterChange('needs_grading')}>Cần chấm</button>
          </div>
        </div>
        <div className="assignment-grading__student-list">{props.visibleStudents.length===0
          ? <p className="assignment-grading__student-list-empty">Chưa có bài nộp</p>
          :props.visibleStudents.map((student) => <button type="button" key={student.studentId} className={student.studentId===selectedStudent?.studentId? 'is-active':''} onClick={() => props.onSelectStudent(student.studentId)}><span style={{ background: student.color }}>{student.initials}</span><div><strong>{student.name}</strong><small>Nộp: {student.submittedAt}</small></div><em className={`is-${student.status}`}>{statusLabel(student)}</em></button>)}</div>
      </aside>

      <section className="assignment-grading__work">
        <header className="assignment-grading__student-header">
          <button type="button" className="assignment-grading__student-nav" disabled={!props.hasPrevious} onClick={() => props.onNavigateStudent(-1)} aria-label="Học sinh trước"><LeftOutlined /></button>
          <div className="assignment-grading__student-summary">
            <span className={`assignment-grading__header-avatar${selectedStudent? '':' assignment-grading__placeholder-avatar'}`} style={{ background: selectedStudent?.color??'#9aa8b8' }}>{selectedStudent?.initials??'—'}</span>
            <div>
              <h2>{selectedStudent?.name??'Chưa có bài làm để chấm'}</h2>
              <p>{selectedStudent? <>Nộp: {selectedStudent.submittedAt}{selectedStudent.status==='late'&&<b>Nộp muộn</b>}</>:'Chọn học sinh đã nộp để chấm bài.'}</p>
            </div>
            {selectedStudent? <button
              type="button"
              className="assignment-grading__violation-button"
              data-has-violations={(selectedStudent.violationCount??0)>0}
              onClick={() => setIsViolationModalOpen(true)}
              aria-label="Xem chi tiết vi phạm"
            >
              <WarningOutlined aria-hidden /> Vi phạm: {selectedStudent.violationCount==null? 'Chưa có dữ liệu':`${selectedStudent.violationCount} lần`}
            </button>:null}
          </div>
          <button type="button" className="assignment-grading__student-nav" disabled={!props.hasNext} onClick={() => props.onNavigateStudent(1)} aria-label="Học sinh sau"><RightOutlined /></button>
        </header>
        <div className="assignment-grading__questions" ref={questionsRef}>{props.data.questions.map((question, index) => {
          const answer=answerByQuestionId.get(question.questionId)
          const qType=String(question.type||'').toLowerCase()

          if(qType==='multiple_choice') {
            const hasSelection=Boolean(answer?.selectedOptionLabel)
            const correct=hasSelection&&answer?.selectedOptionLabel===question.correctOptionLabel
            return <article key={question.questionId}><div className="assignment-grading__question-head"><div><strong>Câu {index+1}</strong><span>Trắc nghiệm</span></div>{hasSelection? <em className={correct? 'is-correct':'is-wrong'}>{correct? `${formatPoints(question.score)} điểm`:'Sai'}</em>:null}</div><AssignmentRichContent content={question.content} figureUrls={props.data.figureUrls} figurePreviewUrls={props.data.figurePreviewUrls} /><div className="assignment-grading__options">{question.options?.map((option) => <div key={option.label} className={hasSelection&&answer?.selectedOptionLabel===option.label? (correct? 'is-correct':'is-wrong'):''}><b>{option.label}</b><AssignmentRichContent content={option.content} figureUrls={props.data.figureUrls} figurePreviewUrls={props.data.figurePreviewUrls} /></div>)}</div><p className="assignment-grading__correct-answer">Đáp án đúng: <b>{question.correctOptionLabel}</b></p></article>
          }

          // Essay question — render with AI grading card
          const essayAnswer=answer??{
            questionId: question.questionId,
            score: null,
            comment: '',
            text: '',
            attachments: [],
          }
          const imageAttachments=(essayAnswer.attachments??[]).filter((item) => item.kind==='images')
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
                comment: essayAnswer.comment??'',
                text: essayAnswer.text??'',
                attachments: (essayAnswer.attachments??[]).map((a) => ({
                  attachmentId: a.attachmentId,
                  title: a.title,
                  kind: a.kind,
                  pageCount: a.pageCount,
                  imageUrls: a.imageUrls,
                  pdfUrl: a.pdfUrl,
                  description: a.description,
                })),
                aiResult: normalizeAiResult(essayAnswer.aiResult, question.score),
                aiFeedbackJson: essayAnswer.aiFeedbackJson,
                aiSuggestedScore: essayAnswer.aiSuggestedScore,
                gradingStatus: essayAnswer.gradingStatus,
              }}
              questionIndex={index}
              attemptId={selectedStudent?.attemptId}
              assignmentId={props.data.assignmentId}
              sessionTitle={props.data.title}
              onScoreChange={(score) => props.onAnswerChange(question.questionId, { score })}
              onCommentChange={(comment) => props.onAnswerChange(question.questionId, { comment })}
              onAnswerChange={(changes) => props.onAnswerChange(question.questionId, changes)}
              gradingBusy={Boolean(gradingLocked)}
              onOpenAttachment={(attachment, pageIndex) => setOpenedAttachment({ attachment, questionId: question.questionId, pageIndex, imageAttachments })}
              onOpenDocx={(attachment) => setOpenedDocx({ attachment, questionId: question.questionId })}
            />
          )
        })}</div>
      </section>

      <aside className="assignment-grading__score-panel">
        {selectedStudent?.saveState&&selectedStudent.saveState!=='idle'? <p className={`assignment-grading__save-state is-${selectedStudent.saveState}`}>{saveStateLabel(selectedStudent.saveState)}</p>:null}
        <nav className="assignment-grading__question-map" aria-label="Đi đến câu hỏi">
          <strong>Câu hỏi</strong>
          <div>
            {props.data.questions.map((question, index) => {
              const answer=answerByQuestionId.get(question.questionId)
              const hasScore=answer?.score!=null
              const result=normalizeAiResult(answer?.aiResult, question.score)??normalizeAiResult(answer?.aiFeedbackJson, question.score)
              const needsReview=question.type==='essay'&&['NEEDS_REVIEW', 'HIGH_RISK_MANDATORY_REVIEW', 'MEDIUM_RISK_REVIEW_RECOMMENDED'].includes(result?.reviewStatus?.toUpperCase()??'')
              const reviewTitle=result?.reviewStatus?.toUpperCase()==='HIGH_RISK_MANDATORY_REVIEW'? 'Bắt buộc giáo viên duyệt':'Khuyến nghị giáo viên duyệt'
              const label=`Đi đến câu ${index+1} · ${hasScore? 'Đã có điểm':'Chưa có điểm'}${needsReview? ` · ${reviewTitle}`:''}`
              return <button
                type="button"
                key={question.questionId}
                className={hasScore? 'is-scored':undefined}
                aria-label={label}
                title={label}
                onClick={() => questionsRef.current?.children[index]?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              >{index+1}{needsReview&&<WarningOutlined className="assignment-grading__question-warning" aria-hidden />}</button>
            })}
          </div>
        </nav>

        {selectedStudent&&selectedStudent.finalScore==null? <p className="assignment-grading__pending-hint">Tạm tính</p>:null}
        <div className="assignment-grading__total">
          <span>{formatPoints(displayedTotal)}</span>
          <small>/ {formatPoints(props.data.totalScore)} điểm</small>
        </div>
        <dl><div><dt>Trắc nghiệm</dt><dd>{formatPoints(mcScore)}/{formatPoints(mcMax||0)}</dd></div><div><dt>Tự luận</dt><dd>{showEssayScore? formatPoints(essayScore):'—'}/{formatPoints(essayMax||0)}</dd></div></dl>
        <label>Nhận xét chung<Input.TextArea autoSize={{ minRows: 2 }} disabled={gradingLocked} value={selectedStudent?.generalComment??''} onChange={(event) => props.onGeneralCommentChange(event.target.value)} placeholder="Nhận xét cho học sinh..." /></label>

        {props.onPublishGrades&&<Button loading={props.gradingBusy} disabled={props.gradingBusy||!props.data.students.some(student => student.status==='graded'||(student.attemptId&&essayQuestions.every(question => student.answers.find(answer => answer.questionId===question.questionId)?.score!=null)))} onClick={props.onPublishGrades}>Công bố điểm</Button>}
      </aside>
    </ResizableGradingLayout>

    <SubmissionAnnotationWorkspace
      open={openedAttachment!==null}
      attachment={openedAttachment?.attachment??null}
      imageAttachments={openedAttachment?.imageAttachments}
      initialPageIndex={openedAttachment?.pageIndex}
      score={openedAttachment? answerByQuestionId.get(openedAttachment.questionId)?.score??null:null}
      maxScore={openedAttachment? props.data.questions.find(question => question.questionId===openedAttachment.questionId)?.score??0:0}
      context={{ assignmentId: props.data.assignmentId, studentId: selectedStudent?.studentId??'', questionId: openedAttachment?.questionId??'', attemptId: selectedStudent?.attemptId }}
      onSaveScore={score => { if(openedAttachment) props.onAnswerChange(openedAttachment.questionId, { score }) }}
      onClose={() => setOpenedAttachment(null)}
    />
    {openedDocx&&selectedStudent? <Suspense fallback={null}><DocxSubmissionPreview open fileName={openedDocx.attachment.title} attachmentId={openedDocx.attachment.attachmentId} attemptId={selectedStudent.attemptId} context={{ assignmentId: props.data.assignmentId, studentId: selectedStudent.studentId, questionId: openedDocx.questionId, attemptId: selectedStudent.attemptId }} score={answerByQuestionId.get(openedDocx.questionId)?.score??null} maxScore={props.data.questions.find(question => question.questionId===openedDocx.questionId)?.score??0} onSaveScore={next => props.onAnswerChange(openedDocx.questionId, { score: next })} onClose={() => setOpenedDocx(null)} /></Suspense>:null}
    {selectedStudent? <AttemptViolationDetailModal
      open={isViolationModalOpen}
      onClose={() => setIsViolationModalOpen(false)}
      studentName={selectedStudent.name}
      examTitle={props.data.title}
      violationCount={selectedStudent.violationCount??0}
      attemptId={selectedStudent.attemptId}
      assignmentId={props.data.assignmentId}
    />:null}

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
