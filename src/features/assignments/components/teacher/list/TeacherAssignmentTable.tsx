import { CalendarOutlined, CheckCircleOutlined, FileTextOutlined, FormOutlined, SyncOutlined, ThunderboltOutlined, UndoOutlined } from '@ant-design/icons'
import { Button, Tag, message } from 'antd'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { teacherAssignmentGradingPath, teacherAssignmentWorkflowPath, teacherRestoredAssignmentEditorPath } from '@/shared/constants/routes'
import { isBatchRubricCompleted, isBatchRubricPending, subscribeBatchRubricStore } from '../../../utils/batchRubricStore'
import { teacherGradingApi } from '@/features/grading/api/teacherGrading.api'
import { BatchAiGradingModal } from '@/features/grading/components/teacher/BatchAiGradingModal'
import {
  clearBatchAiGradingPending,
  failBatchAiGradingPending,
  isBatchAiGradingCompleted,
  isBatchAiGradingPending,
  markBatchAiGradingPending,
  subscribeBatchAiGradingStore,
} from '@/features/grading/services/batchAiGradingStore'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import type { TeacherAssignmentSummary } from '../../../types/assignment.types'
import type { TeacherExamImportDraft } from '../../../types/assignmentImport.types'
import { AssignmentStatusBadge } from '../../common/AssignmentStatusBadge'

interface TeacherAssignmentTableProps {
  assignments: TeacherAssignmentSummary[]
  drafts?: TeacherExamImportDraft[]
  openingDraftId?: string | null
  onOpenDraft?: (draft: TeacherExamImportDraft) => void
}

function assignmentMeta(assignment: TeacherAssignmentSummary) {
  const parts = [assignment.isExam ? 'Kiểm tra' : 'Bài tập']
  if (assignment.isExam && assignment.durationMinutes) parts.push(`${assignment.durationMinutes} phút`)
  parts.push(assignment.deadline
    ? `Hạn ${new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(assignment.deadline))}`
    : 'Không có hạn nộp')
  return parts.join(' · ')
}

function isBatchAiResolved(data: Awaited<ReturnType<typeof teacherGradingApi.getGrading>>) {
  return data.students.length > 0 && data.students.every((student) =>
    String(student.status).toLowerCase() === 'graded' || (student.pendingEssayCount ?? 0) === 0
  )
}

function AssignmentRow({ assignment }: { assignment: TeacherAssignmentSummary }) {
  const [isAiModalOpen, setIsAiModalOpen] = useState(false)
  const [isAiPending, setIsAiPending] = useState(() => isBatchAiGradingPending(assignment.assignmentId))
  const [isAiCompleted, setIsAiCompleted] = useState(() => isBatchAiGradingCompleted(assignment.assignmentId))
  const [progress, setProgress] = useState<{ completed: number; total: number } | null>(null)
  const [essayQuestionCount, setEssayQuestionCount] = useState<number | null>(null)
  const canBatchGradeAi = assignment.status === 'PUBLISHED' && assignment.submittedCount > 0
  const showCompleted = isAiCompleted || (assignment.status === 'PUBLISHED' && assignment.submittedCount > 0 && assignment.needsGradingCount === 0)

  useEffect(() => {
    setIsAiPending(isBatchAiGradingPending(assignment.assignmentId))
    setIsAiCompleted(isBatchAiGradingCompleted(assignment.assignmentId))
    return subscribeBatchAiGradingStore(() => {
      setIsAiPending(isBatchAiGradingPending(assignment.assignmentId))
      setIsAiCompleted(isBatchAiGradingCompleted(assignment.assignmentId))
    })
  }, [assignment.assignmentId])

  useEffect(() => {
    if (!isAiPending) return

    const poll = () => {
      void teacherGradingApi.getGrading(assignment.assignmentId)
        .then((grading) => {
          const completed = grading.students.filter((student) =>
            String(student.status).toLowerCase() === 'graded' || (student.pendingEssayCount ?? 0) === 0
          ).length
          const total = grading.students.length
          setProgress({ completed, total })

          if (isBatchAiResolved(grading)) {
            setIsAiPending(false)
            setIsAiCompleted(true)
            clearBatchAiGradingPending(assignment.assignmentId)
          }
        })
        .catch(() => {
          // Keep polling on transient network/API errors.
        })
    }

    poll()
    const timer = window.setInterval(poll, 4000)

    return () => window.clearInterval(timer)
  }, [assignment.assignmentId, isAiPending])

  const startBatchAiGrade = async () => {
    setIsAiModalOpen(false)
    setIsAiPending(true)
    setIsAiCompleted(false)
    markBatchAiGradingPending(assignment.assignmentId)
    try {
      const result = await teacherGradingApi.batchGradeAi(assignment.assignmentId)
      setIsAiCompleted(false)
      void message.success(`Đã đưa ${result.totalSubmissionsQueued} bài nộp (${result.totalEssayQuestionsQueued} câu tự luận) vào hàng đợi chấm AI.`)
    } catch (error) {
      setIsAiPending(false)
      failBatchAiGradingPending(assignment.assignmentId)
      void message.error(getApiErrorMessage(error, 'Không thể khởi tạo chấm tự động bằng AI.'))
    }
  }

  const openBatchAiModal = async () => {
    setIsAiModalOpen(true)
    if (essayQuestionCount != null) return
    try {
      const grading = await teacherGradingApi.getGrading(assignment.assignmentId)
      const count = grading.questions.filter((question) => String(question.questionType).toUpperCase() === 'ESSAY').length
      setEssayQuestionCount(count)
    } catch (error) {
      setEssayQuestionCount(0)
      void message.error(getApiErrorMessage(error, 'Không tải được số câu tự luận.'))
    }
  }

  const draftHref = assignment.status === 'DRAFT'
    ? assignment.mockLifecycle === 'restored_draft'
      ? teacherRestoredAssignmentEditorPath(assignment.assignmentId, assignment.classId)
      : assignment.importJobId ? teacherAssignmentWorkflowPath(assignment.importJobId, assignment.classId, 'editor') : null
    : null
  const gradingHref = assignment.status === 'PUBLISHED'
    ? teacherAssignmentGradingPath(assignment.assignmentId, assignment.classId)
    : null

  const body = <>
    <span className={`teacher-assignments__file-type${assignment.isExam ? ' is-exam' : ''}`}>
      {assignment.isExam ? <FormOutlined /> : <FileTextOutlined />}
    </span>
    <div className="teacher-assignments__assignment-copy">
      <strong title={assignment.title}>{assignment.title}</strong>
      <span>{assignmentMeta(assignment)}</span>
    </div>
    <div className="teacher-assignments__assignment-stats">
      <AssignmentStatusBadge status={assignment.status} />
      <span>{assignment.submittedCount}/{assignment.totalStudentCount} đã nộp</span>
      {assignment.needsGradingCount > 0 && <em>{assignment.needsGradingCount} cần chấm</em>}
    </div>
    {canBatchGradeAi ? (
      <Button
        htmlType="button"
        size="small"
        className={`teacher-assignments__ai-grade-btn${showCompleted ? ' is-completed' : ''}`}
        icon={isAiPending ? <SyncOutlined spin /> : showCompleted ? <CheckCircleOutlined /> : <ThunderboltOutlined />}
        loading={isAiPending}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          void openBatchAiModal()
        }}
      >
        {isAiPending
          ? (progress ? `Đang chấm... ${progress.completed}/${progress.total}` : 'Đang chấm...')
          : showCompleted ? 'Đã chấm xong' : 'Chấm tự động'}
      </Button>
    ) : null}
    <BatchAiGradingModal
      open={isAiModalOpen}
      submissionCount={assignment.submittedCount}
      essayQuestionCount={essayQuestionCount}
      loading={isAiPending}
      onCancel={() => setIsAiModalOpen(false)}
      onStart={() => { void startBatchAiGrade() }}
    />
  </>

  if (draftHref) {
    return <Link className="teacher-assignments__assignment-row is-clickable" to={draftHref}>{body}</Link>
  }

  if (gradingHref) {
    return <Link className="teacher-assignments__assignment-row is-clickable" to={gradingHref}>{body}</Link>
  }

  return <article className="teacher-assignments__assignment-row">{body}</article>
}

export function DeletedAssignmentRow({ assignment, onRestore }: { assignment: TeacherAssignmentSummary; onRestore: (assignmentId: string) => void }) {
  return <article className="teacher-assignments__assignment-row is-deleted">
    <span className={`teacher-assignments__file-type${assignment.isExam ? ' is-exam' : ''}`}>
      {assignment.isExam ? <FormOutlined /> : <FileTextOutlined />}
    </span>
    <div className="teacher-assignments__assignment-copy">
      <strong title={assignment.title}>{assignment.title}</strong>
      <span>{assignmentMeta(assignment)}</span>
    </div>
    <button type="button" className="teacher-assignments__restore" onClick={() => onRestore(assignment.assignmentId)}><UndoOutlined /> Khôi phục</button>
  </article>
}

function ExamImportDraftRow({ draft, opening, onOpen }: { draft: TeacherExamImportDraft; opening: boolean; onOpen?: (draft: TeacherExamImportDraft) => void }) {
  const [isPending, setIsPending] = useState(() => isBatchRubricPending(draft.jobId))
  const [isCompleted, setIsCompleted] = useState(() => isBatchRubricCompleted(draft.jobId))

  useEffect(() => {
    setIsPending(isBatchRubricPending(draft.jobId))
    setIsCompleted(isBatchRubricCompleted(draft.jobId))
    return subscribeBatchRubricStore(() => {
      setIsPending(isBatchRubricPending(draft.jobId))
      setIsCompleted(isBatchRubricCompleted(draft.jobId))
    })
  }, [draft.jobId])

  const stats = (
    <div className="teacher-assignments__assignment-stats">
      <AssignmentStatusBadge status="DRAFT" />
      {isPending ? (
        <Tag color="purple" icon={<SyncOutlined spin />}>
          Đang tạo Barem AI...
        </Tag>
      ) : isCompleted ? (
        <Tag color="green" icon={<CheckCircleOutlined />}>
          Đã có Barem AI
        </Tag>
      ) : null}
      <span>Chưa xuất bản</span>
    </div>
  )

  if (onOpen) return <button
    type="button"
    className="teacher-assignments__assignment-row is-clickable is-import-draft"
    disabled={opening}
    onClick={() => onOpen(draft)}
  >
    <span className="teacher-assignments__file-type is-exam"><FormOutlined /></span>
    <div className="teacher-assignments__assignment-copy">
      <strong title={draft.examName}>{draft.examName}</strong>
      <span>Đề chưa xuất bản · Tiếp tục chỉnh sửa</span>
    </div>
    {stats}
  </button>
  return <Link
    className="teacher-assignments__assignment-row is-clickable is-import-draft"
    to={teacherAssignmentWorkflowPath(draft.jobId, draft.classId, 'editor')}
  >
    <span className="teacher-assignments__file-type is-exam"><FormOutlined /></span>
    <div className="teacher-assignments__assignment-copy"><strong title={draft.examName}>{draft.examName}</strong><span>Đề chưa xuất bản · Tiếp tục chỉnh sửa</span></div>
    {stats}
  </Link>
}

export function TeacherAssignmentTable({ assignments, drafts = [], openingDraftId, onOpenDraft }: TeacherAssignmentTableProps) {
  const groupsBySession = new Map<string, {
    sessionId: string
    session: TeacherAssignmentSummary['session']
    assignments: TeacherAssignmentSummary[]
    drafts: TeacherExamImportDraft[]
  }>()

  assignments.forEach((assignment) => {
    if (!assignment.sessionId) return
    const current = groupsBySession.get(assignment.sessionId) ?? {
      sessionId: assignment.sessionId,
      session: assignment.session,
      assignments: [],
      drafts: [],
    }
    if (!current.session && assignment.session) current.session = assignment.session
    current.assignments.push(assignment)
    groupsBySession.set(assignment.sessionId, current)
  })

  drafts.forEach((draft) => {
    const current = groupsBySession.get(draft.sessionId) ?? {
      sessionId: draft.sessionId,
      session: draft.session,
      assignments: [],
      drafts: [],
    }
    if (!current.session && draft.session) current.session = draft.session
    current.drafts.push(draft)
    groupsBySession.set(draft.sessionId, current)
  })

  const groups = Array.from(groupsBySession.values())
    .sort((left, right) => {
      const leftTime = left.session ? new Date(left.session.startDateTime).getTime() : 0
      const rightTime = right.session ? new Date(right.session.startDateTime).getTime() : 0
      return rightTime - leftTime
    })

  if (!groups.length) return <div className="teacher-assignments__empty">Chưa có bài tập nào gắn với buổi học.</div>

  return <div className="teacher-assignments__sessions">
    {groups.map(({ sessionId, session, assignments: sessionAssignments, drafts: sessionDrafts }) => {
      const lessonNumber = session?.lesson?.lessonNumber
      const sessionTitle = session?.lesson?.title
        ?? (session ? `Buổi học ngày ${new Intl.DateTimeFormat('vi-VN').format(new Date(session.startDateTime))}` : 'Buổi học — Chưa có thông tin lịch')
      const sessionTime = session
        ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(session.startDateTime))
        : null
      return <section className="teacher-assignments__session" key={sessionId}>
        <header>
          <span className={`teacher-assignments__session-badge${session ? ` is-${session.status.toLowerCase()}` : ''}`}>
            {lessonNumber ? `Buổi ${String(lessonNumber).padStart(2, '0')}` : 'Buổi học'}
          </span>
          <div><strong>{sessionTitle}</strong>{sessionTime && <small><CalendarOutlined /> {sessionTime}</small>}</div>
          <span>{sessionAssignments.length + sessionDrafts.length} bài tập</span>
        </header>
        <div>
          {sessionDrafts.map((draft) => <ExamImportDraftRow draft={draft} opening={openingDraftId === draft.jobId} onOpen={onOpenDraft} key={draft.jobId} />)}
          {sessionAssignments.map((assignment) => <AssignmentRow assignment={assignment} key={assignment.assignmentId} />)}
        </div>
      </section>
    })}
  </div>
}

export { AssignmentRow }
