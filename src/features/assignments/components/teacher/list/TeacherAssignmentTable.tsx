import { BatchAiGradingModal, PendingRubricReviewButton, useAssignmentBatchAi, useRubricGenerating } from '@/features/grading'
import {
  teacherAssignmentGradingPath,
  teacherAssignmentWorkflowPath,
  teacherRestoredAssignmentEditorPath,
} from '@/shared/constants/routes'
import {
  CheckCircleOutlined,
  CalendarOutlined,
  DownOutlined,
  FileTextOutlined,
  FormOutlined,
  SyncOutlined,
  ThunderboltOutlined,
  UndoOutlined,
} from '@ant-design/icons'
import { Button, Pagination, Tag } from 'antd'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { TeacherAssignmentSummary } from '../../../types/assignment.types'
import type { TeacherExamImportDraft } from '../../../types/assignmentImport.types'
import {
  isBatchRubricCompleted,
  isBatchRubricPending,
  subscribeBatchRubricStore,
} from '../../../utils/batchRubricStore'
import { AssignmentStatusBadge } from '../../common/AssignmentStatusBadge'
import { highlightParts } from '../../../utils/teacherAssignmentSearch'

function HighlightedText({ text, tokens }: { text: string; tokens?: string[] }) {
  if (!tokens?.length) return <>{text}</>
  return <>{highlightParts(text, tokens).map((part, index) => part.match ? <mark key={index}>{part.text}</mark> : part.text)}</>
}

interface TeacherAssignmentTableProps {
  assignments: TeacherAssignmentSummary[]
  drafts?: TeacherExamImportDraft[]
  openingDraftId?: string | null
  onOpenDraft?: (draft: TeacherExamImportDraft) => void
  searchTokens?: string[]
  sortOrder?: 'newest' | 'oldest'
}

function assignmentMeta(assignment: TeacherAssignmentSummary) {
  const parts = [assignment.isExam ? 'Kiểm tra' : 'Bài tập']
  if (assignment.isExam && assignment.durationMinutes)
    parts.push(`${assignment.durationMinutes} phút`)
  parts.push(
    assignment.deadline
      ? `Hạn ${new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(assignment.deadline))}`
      : 'Không có hạn nộp',
  )
  return parts.join(' · ')
}

function AssignmentRow({
  assignment,
  searchTokens,
}: {
  assignment: TeacherAssignmentSummary
  searchTokens?: string[]
}) {
  const {
    isAiModalOpen,
    setIsAiModalOpen,
    isAiPending,
    progress,
    canBatchGradeAi,
    showCompleted,
    batchState,
    startBatchAiGrade,
    openBatchAiModal,
  } = useAssignmentBatchAi(assignment)
  const isGeneratingRubric = useRubricGenerating(assignment.assignmentId)

  const draftHref =
    assignment.status === 'DRAFT'
      ? assignment.mockLifecycle === 'restored_draft'
        ? teacherRestoredAssignmentEditorPath(
            assignment.assignmentId,
            assignment.classId,
          )
        : assignment.importJobId
          ? teacherAssignmentWorkflowPath(
              assignment.importJobId,
              assignment.classId,
              'editor',
            )
          : null
      : null
  const gradingHref =
    assignment.status === 'PUBLISHED'
      ? teacherAssignmentGradingPath(
          assignment.assignmentId,
          assignment.classId,
        )
      : null
  const rowClassName = `teacher-assignments__assignment-row${assignment.status === 'DRAFT' ? ' is-draft' : ''}${canBatchGradeAi ? ' has-ai-action' : ''}`

  const body = (
    <>
      <span
        className={`teacher-assignments__file-type${assignment.isExam ? ' is-exam' : ''}`}
      >
        {assignment.isExam ? <FormOutlined /> : <FileTextOutlined />}
      </span>
      <div className="teacher-assignments__assignment-copy">
        <strong title={assignment.title}><HighlightedText text={assignment.title} tokens={searchTokens} /></strong>
        <span>{assignmentMeta(assignment)}</span>
      </div>
      <div className="teacher-assignments__row-status">
        <AssignmentStatusBadge status={assignment.status} />
      </div>
      {assignment.status !== 'DRAFT' && <span className="teacher-assignments__row-progress">{assignment.submittedCount}/{assignment.totalStudentCount} đã nộp</span>}
      {canBatchGradeAi ? (
        <div className="teacher-assignments__ai-actions">
        <PendingRubricReviewButton
          assignmentId={assignment.assignmentId}
          size="small"
          onStartGrading={() => {
            void startBatchAiGrade()
          }}
        />
        <Button
          htmlType="button"
          size="small"
          className={`teacher-assignments__ai-grade-btn${showCompleted ? ' is-completed' : ''}`}
          icon={
            isAiPending || isGeneratingRubric ? (
              <SyncOutlined spin />
            ) : showCompleted ? (
              <CheckCircleOutlined />
            ) : (
              <ThunderboltOutlined />
            )
          }
          loading={isAiPending}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void openBatchAiModal()
          }}
        >
          {isGeneratingRubric && !isAiPending
            ? 'Đang tạo barem...'
            : isAiPending
            ? progress
              ? `Đang chấm... ${progress.completed}/${progress.total}`
              : 'Đang chấm...'
            : showCompleted
              ? 'Đã chấm xong'
              : batchState === 'failed'
                ? 'Chấm AI thất bại · Thử lại'
                : batchState === 'unknown'
                  ? 'Chưa rõ kết quả · Thử lại'
                  : 'Chấm tự động'}
        </Button>
        </div>
      ) : null}
      <BatchAiGradingModal
        open={isAiModalOpen}
        assignmentId={assignment.assignmentId}
        submissionCount={assignment.submittedCount}
        loading={isAiPending}
        onCancel={() => setIsAiModalOpen(false)}
        onStart={() => {
          void startBatchAiGrade()
        }}
      />
    </>
  )

  if (draftHref) {
    return (
      <Link
        className={`${rowClassName} is-clickable`}
        to={draftHref}
      >
        {body}
      </Link>
    )
  }

  if (gradingHref) {
    return (
      <Link
        className={`${rowClassName} is-clickable`}
        to={gradingHref}
      >
        {body}
      </Link>
    )
  }

  return (
    <article className={rowClassName}>{body}</article>
  )
}

export function DeletedAssignmentRow({
  assignment,
  onRestore,
}: {
  assignment: TeacherAssignmentSummary
  onRestore: (assignmentId: string) => void
}) {
  return (
    <article className="teacher-assignments__assignment-row is-deleted">
      <span
        className={`teacher-assignments__file-type${assignment.isExam ? ' is-exam' : ''}`}
      >
        {assignment.isExam ? <FormOutlined /> : <FileTextOutlined />}
      </span>
      <div className="teacher-assignments__assignment-copy">
        <strong title={assignment.title}>{assignment.title}</strong>
        <span>{assignmentMeta(assignment)}</span>
      </div>
      <button
        type="button"
        className="teacher-assignments__restore"
        onClick={() => onRestore(assignment.assignmentId)}
      >
        <UndoOutlined /> Khôi phục
      </button>
    </article>
  )
}

function ExamImportDraftRow({
  draft,
  opening,
  onOpen,
  searchTokens,
}: {
  draft: TeacherExamImportDraft
  opening: boolean
  onOpen?: (draft: TeacherExamImportDraft) => void
  searchTokens?: string[]
}) {
  const [isPending, setIsPending] = useState(() =>
    isBatchRubricPending(draft.jobId),
  )
  const [isCompleted, setIsCompleted] = useState(() =>
    isBatchRubricCompleted(draft.jobId),
  )

  useEffect(() => {
    setIsPending(isBatchRubricPending(draft.jobId))
    setIsCompleted(isBatchRubricCompleted(draft.jobId))
    return subscribeBatchRubricStore(() => {
      setIsPending(isBatchRubricPending(draft.jobId))
      setIsCompleted(isBatchRubricCompleted(draft.jobId))
    })
  }, [draft.jobId])

  const stats = (
    <>
      <div className="teacher-assignments__row-status"><AssignmentStatusBadge status="DRAFT" /></div>
      {(isPending || isCompleted) && <div className="teacher-assignments__row-progress">{isPending ? (
        <Tag color="purple" icon={<SyncOutlined spin />}>
          Đang tạo Barem AI...
        </Tag>
      ) : (
        <Tag color="green" icon={<CheckCircleOutlined />}>
          Đã có Barem AI
        </Tag>
      )}</div>}
    </>
  )

  if (onOpen)
    return (
      <button
        type="button"
        className={`teacher-assignments__assignment-row is-clickable is-import-draft is-draft${isPending || isCompleted ? ' has-aux-status' : ''}`}
        disabled={opening}
        onClick={() => onOpen(draft)}
      >
        <span className="teacher-assignments__file-type is-exam">
          <FormOutlined />
        </span>
        <div className="teacher-assignments__assignment-copy">
          <strong title={draft.examName}><HighlightedText text={draft.examName} tokens={searchTokens} /></strong>
          {/* <span>Đề chưa xuất bản · Tiếp tục chỉnh sửa</span> */}
        </div>
        {stats}
      </button>
    )
  return (
    <Link
      className={`teacher-assignments__assignment-row is-clickable is-import-draft is-draft${isPending || isCompleted ? ' has-aux-status' : ''}`}
      to={teacherAssignmentWorkflowPath(draft.jobId, draft.classId, 'editor')}
    >
      <span className="teacher-assignments__file-type is-exam">
        <FormOutlined />
      </span>
      <div className="teacher-assignments__assignment-copy">
        <strong title={draft.examName}><HighlightedText text={draft.examName} tokens={searchTokens} /></strong>
        <span>Đề chưa xuất bản · Tiếp tục chỉnh sửa</span>
      </div>
      {stats}
    </Link>
  )
}

export function TeacherAssignmentTable({
  assignments,
  drafts = [],
  openingDraftId,
  onOpenDraft,
  searchTokens,
  sortOrder = 'newest',
}: TeacherAssignmentTableProps) {
  const [expandedSessions, setExpandedSessions] = useState<Set<string> | null>(null)
  const [collapsedWhileSearching, setCollapsedWhileSearching] = useState<Set<string>>(new Set())
  const [page, setPage] = useState(1)
  const scrollRef = useRef<HTMLDivElement>(null)
  const groupsBySession = new Map<
    string,
    {
      sessionId: string
      session: TeacherAssignmentSummary['session']
      assignments: TeacherAssignmentSummary[]
      drafts: TeacherExamImportDraft[]
    }
  >()

  assignments.forEach((assignment) => {
    if (!assignment.sessionId) return
    const current = groupsBySession.get(assignment.sessionId) ?? {
      sessionId: assignment.sessionId,
      session: assignment.session,
      assignments: [],
      drafts: [],
    }
    if (!current.session && assignment.session)
      current.session = assignment.session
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

  const groups = Array.from(groupsBySession.values()).sort((left, right) => {
    const leftTime = left.session
      ? new Date(left.session.startDateTime).getTime()
      : 0
    const rightTime = right.session
      ? new Date(right.session.startDateTime).getTime()
      : 0
    return sortOrder === 'oldest' ? leftTime - rightTime : rightTime - leftTime
  })
  const pageSize = 10
  const currentPage = Math.min(page, Math.max(1, Math.ceil(groups.length / pageSize)))
  const pageGroups = groups.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  if (!groups.length)
    return (
      <div className="teacher-assignments__empty">
        Chưa có bài tập nào gắn với buổi học.
      </div>
    )

  return (
    <div className="teacher-assignments__session-list">
      <div className="teacher-assignments__sessions teacher-assignments__sessions-scroll" ref={scrollRef}>
      {pageGroups.map(
        ({
          sessionId,
          session,
          assignments: sessionAssignments,
          drafts: sessionDrafts,
        }) => {
          const lessonNumber = session?.lesson?.lessonNumber
          const sessionTitle = session?.lesson?.title
          const sessionDate = session
            ? new Intl.DateTimeFormat('vi-VN').format(new Date(session.startDateTime))
            : 'Buổi học — Chưa có thông tin lịch'
          const needsGradingCount = sessionAssignments.reduce(
            (total, item) => (item.status === 'DRAFT' ? total : total + item.needsGradingCount),
            0,
          )
          const draftCount =
            sessionDrafts.length +
            sessionAssignments.filter(
              (item) =>
                item.status === 'DRAFT' &&
                (!item.importJobId || !sessionDrafts.some((draft) => draft.jobId === item.importJobId)),
            ).length
          const lessonLabel = [lessonNumber ? `Buổi ${String(lessonNumber).padStart(2, '0')}` : null, sessionTitle]
            .filter(Boolean)
            .join(' · ')
          const isSearching = Boolean(searchTokens?.length)
          const isExpanded = isSearching
            ? !collapsedWhileSearching.has(sessionId)
            : expandedSessions?.has(sessionId) ?? (pageGroups[0]?.sessionId === sessionId)
          const toggleSession = () =>
            isSearching
              ? setCollapsedWhileSearching((previous) => {
                const next = new Set(previous)
                if (next.has(sessionId)) next.delete(sessionId)
                else next.add(sessionId)
                return next
              })
              : setExpandedSessions((previous) => {
              const next = new Set(previous ?? (pageGroups[0] ? [pageGroups[0].sessionId] : []))
              if (next.has(sessionId)) next.delete(sessionId)
              else next.add(sessionId)
              return next
            })
          return (
            <section className={`teacher-assignments__session${needsGradingCount > 0 ? ' has-alert' : ''}`} key={sessionId}>
              <header
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
                onClick={toggleSession}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    toggleSession()
                  }
                }}
              >
                <span className="teacher-assignments__session-badge" aria-hidden="true"><CalendarOutlined /></span>
                <div>
                  <span className="teacher-assignments__session-toggle">
                    <strong>{sessionDate}</strong>
                    {lessonLabel && <small className="teacher-assignments__session-lesson" aria-hidden="true">{lessonLabel}</small>}
                    {session && !sessionTitle && <span className="teacher-assignments__visually-hidden">Ngày {sessionDate}</span>}
                    {sessionTitle && <span className="teacher-assignments__visually-hidden">{sessionTitle}</span>}
                    {lessonNumber && <span className="teacher-assignments__visually-hidden">Buổi {String(lessonNumber).padStart(2, '0')}</span>}
                  </span>
                  {/* {sessionTime && <small><CalendarOutlined /> {sessionTime}</small>} */}
                </div>
                <span className="teacher-assignments__session-flags">
                  {needsGradingCount > 0 && <span className="teacher-assignments__flag is-alert">{needsGradingCount} cần chấm</span>}
                  {draftCount > 0 && <span className="teacher-assignments__flag">{draftCount} nháp</span>}
                </span>
                <span className="teacher-assignments__session-count">
                  {sessionAssignments.length + sessionDrafts.length} bài tập
                </span>
                <DownOutlined className={`teacher-assignments__session-chevron${isExpanded ? ' is-expanded' : ''}`} />
              </header>
              <div hidden={!isExpanded}>
                {sessionDrafts.map((draft) => (
                  <ExamImportDraftRow
                    draft={draft}
                    opening={openingDraftId === draft.jobId}
                    onOpen={onOpenDraft}
                    searchTokens={searchTokens}
                    key={draft.jobId}
                  />
                ))}
                {sessionAssignments.map((assignment) => (
                  <AssignmentRow
                    assignment={assignment}
                    searchTokens={searchTokens}
                    key={assignment.assignmentId}
                  />
                ))}
              </div>
            </section>
          )
        },
      )}
      </div>
      {groups.length > pageSize && (
        <Pagination
          className="teacher-assignments__pagination"
          current={currentPage}
          pageSize={pageSize}
          total={groups.length}
          showSizeChanger={false}
          onChange={(nextPage) => {
            setPage(nextPage)
            setExpandedSessions(null)
            if (scrollRef.current) scrollRef.current.scrollTop = 0
          }}
        />
      )}
    </div>
  )
}

export { AssignmentRow }
