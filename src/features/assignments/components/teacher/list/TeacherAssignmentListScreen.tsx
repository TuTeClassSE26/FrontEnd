import { useMemo, useState } from 'react'
import { Alert, Button, Empty, Modal, Skeleton, Tabs, message } from 'antd'
import {
  CloudUploadOutlined,
  DatabaseOutlined,
  FileAddOutlined,
  RobotOutlined,
  TeamOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import {
  TeacherClassSelector,
  type TeacherClassFilterController,
  type TeacherOwnedClass,
} from '@/features/classes'
import type { TeacherAssignmentSummary } from '../../../types/assignment.types'
import type { TeacherExamImportDraft } from '../../../types/assignmentImport.types'
import { DeletedAssignmentRow, TeacherAssignmentTable } from './TeacherAssignmentTable'
import { TeacherAssignmentFilters } from './TeacherAssignmentFilters'
import { AssignmentEmptyState } from '../../common/AssignmentEmptyState'
import { AssignmentStatusBadge } from '../../common/AssignmentStatusBadge'
import './teacher-assignment-list.css'

export interface TeacherAssignmentListScreenProps {
  classes: TeacherOwnedClass[]
  selectedClassId: string | null
  assignments: TeacherAssignmentSummary[]
  deletedAssignments?: TeacherAssignmentSummary[]
  drafts: TeacherExamImportDraft[]
  classFilter: TeacherClassFilterController
  isAssignmentsLoading: boolean
  error: Error | null
  importPath: string
  aiGeneratePath: string
  onClassChange: (classId: string) => void
  onOpenDraft: (draft: TeacherExamImportDraft) => void
  onRestoreAssignment?: (assignmentId: string) => void
  openingDraftId: string | null
  draftOpenError: string | null
  onRetry: () => void
}

export function TeacherAssignmentListScreen(props: TeacherAssignmentListScreenProps) {
  const navigate = useNavigate()
  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false)
  const [isSourceChooserOpen, setIsSourceChooserOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const selectedClass = props.classes.find((item) => item.classId === props.selectedClassId)
  const visibleAssignments = useMemo(() => {
    const filtered = props.assignments.filter((item) => {
      if (statusFilter === 'draft') return item.status === 'DRAFT'
      if (statusFilter === 'published') return item.status === 'PUBLISHED'
      if (statusFilter === 'needs-grading') return item.status !== 'DRAFT' && item.needsGradingCount > 0
      if (statusFilter === 'missing') return item.status === 'PUBLISHED' && item.submittedCount < item.totalStudentCount
      if (statusFilter === 'closed') return item.status === 'CLOSED'
      return true
    })
    return [...filtered].sort((a, b) => {
      if (sortBy === 'deadline') {
        const deadlineA = a.deadline ? new Date(a.deadline).getTime() : Number.MAX_SAFE_INTEGER
        const deadlineB = b.deadline ? new Date(b.deadline).getTime() : Number.MAX_SAFE_INTEGER
        return deadlineA - deadlineB
      }
      if (sortBy === 'name') return a.title.localeCompare(b.title, 'vi')
      return (b.session ? new Date(b.session.startDateTime).getTime() : 0)
        - (a.session ? new Date(a.session.startDateTime).getTime() : 0)
    })
  }, [props.assignments, sortBy, statusFilter])
  const visibleDrafts = statusFilter === 'all' || statusFilter === 'draft' ? props.drafts : []
  const urgent = props.assignments
    .filter((item) => item.status !== 'DRAFT' && item.deadline && new Date(item.deadline).getTime() > Date.now())
    .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())
    .slice(0, 3)
  const tabItems = [
    {
      key: 'session',
      label: 'Theo buổi',
      children: <TeacherAssignmentTable assignments={visibleAssignments} drafts={visibleDrafts} openingDraftId={props.openingDraftId} onOpenDraft={props.onOpenDraft} />,
    },
    {
      key: 'deleted',
      label: 'Bài tập đã xóa',
      children: props.deletedAssignments?.length
        ? <div className="teacher-assignments__course-list">{props.deletedAssignments.map((item) => <DeletedAssignmentRow key={item.assignmentId} assignment={item} onRestore={props.onRestoreAssignment ?? (() => undefined)} />)}</div>
        : <div className="teacher-assignments__empty">Chưa có bài tập đã xóa.</div>,
    },
  ]

  return (
    <main className={`teacher-assignments${isClassDrawerOpen ? ' has-left-drawer' : ''}`}>
      <div className="teacher-assignments__content">
        <header className="teacher-assignments__header">
          <div className="teacher-assignments__heading">
            <TeacherClassSelector
              heading="Bài tập"
              subtitle="Quản lý đề, bài tập và tiến độ nộp bài của lớp."
              selectedClass={selectedClass}
              classes={props.classes}
              filter={props.classFilter}
              isOpen={isClassDrawerOpen}
              variant="push"
              onOpen={() => setIsClassDrawerOpen(true)}
              onClose={() => setIsClassDrawerOpen(false)}
              onSelect={(classId) => {
                props.onClassChange(classId)
                setIsClassDrawerOpen(false)
              }}
            />
          </div>
          <div className="teacher-assignments__header-actions">
            <button
              type="button"
              className={`teacher-assignments__create${!props.selectedClassId ? ' is-disabled' : ''}`}
              disabled={!props.selectedClassId}
              onClick={() => setIsSourceChooserOpen(true)}
            >
              <FileAddOutlined /> Giao bài tập mới
            </button>
          </div>
        </header>

        <Modal
          open={isSourceChooserOpen}
          onCancel={() => setIsSourceChooserOpen(false)}
          footer={null}
          title="Chọn cách tạo bài tập"
          destroyOnClose
          className="teacher-assignments__source-modal"
        >
          <div className="teacher-assignments__source-options">
            <button
              type="button"
              className="teacher-assignments__source-card"
              onClick={() => {
                setIsSourceChooserOpen(false)
                void message.info('Ngân hàng đề đang được phát triển. Vui lòng dùng tải file hoặc tạo bằng AI.')
              }}
            >
              <DatabaseOutlined />
              <strong>Từ ngân hàng đề</strong>
              <span>Chọn đề có sẵn trong kho câu hỏi (sắp ra mắt).</span>
            </button>
            <button
              type="button"
              className="teacher-assignments__source-card"
              onClick={() => {
                setIsSourceChooserOpen(false)
                navigate(props.importPath)
              }}
            >
              <CloudUploadOutlined />
              <strong>Upload file đề có sẵn</strong>
              <span>Tải PDF/DOCX để AI trích xuất câu hỏi và xem trước đề gốc.</span>
            </button>
            <button
              type="button"
              className="teacher-assignments__source-card"
              onClick={() => {
                setIsSourceChooserOpen(false)
                navigate(props.aiGeneratePath)
              }}
            >
              <RobotOutlined />
              <strong>Tạo bằng AI</strong>
              <span>Cấu hình chủ đề, số câu MCQ/tự luận để AI soạn đề mới.</span>
            </button>
          </div>
        </Modal>

        {props.error && <Alert type="error" showIcon message="Không thể tải danh sách bài tập" description={props.error.message} action={<Button size="small" onClick={props.onRetry}>Thử lại</Button>} />}
        {props.draftOpenError && <Alert type="error" showIcon message="Không thể mở đề để chỉnh sửa" description={props.draftOpenError} />}
        <div className="teacher-assignments__layout">
        <section className="teacher-assignments__main-panel">
          <div className="teacher-assignments__toolbar">
            <div><strong>Danh sách bài tập</strong><span>{visibleAssignments.length + visibleDrafts.length} bài</span></div>
            <TeacherAssignmentFilters status={statusFilter} sort={sortBy} onStatusChange={setStatusFilter} onSortChange={setSortBy} />
          </div>
          {props.isAssignmentsLoading
            ? <Skeleton active paragraph={{ rows: 8 }} />
            : !props.selectedClassId
              ? <Empty description="Chọn lớp để xem bài tập" />
              : props.assignments.length === 0 && (props.deletedAssignments?.length ?? 0) === 0 && props.drafts.length === 0
                ? <AssignmentEmptyState />
                : <Tabs defaultActiveKey="session" items={tabItems} />}
        </section>
        <aside className="teacher-assignments__sidebar">
          {selectedClass && <section className="teacher-assignments__class-card">
            <div className="teacher-assignments__class-avatar">{selectedClass.className.slice(0, 2).toUpperCase()}</div>
            <div><span>Lớp đang chọn</span><h2 title={selectedClass.className}>{selectedClass.className}</h2><p><TeamOutlined /> {selectedClass.studentCount} học viên</p></div>
          </section>}
          <section>
            <header><h2>Sắp cần xử lý</h2><WarningOutlined /></header>
            {urgent.length ? urgent.map((item) => (
              <article key={item.assignmentId}>
                <strong title={item.title}>{item.title}</strong><AssignmentStatusBadge status={item.status} />
                <span>{item.needsGradingCount ? `${item.needsGradingCount} bài cần chấm` : `${item.totalStudentCount - item.submittedCount} học sinh chưa nộp`}</span>
              </article>
            )) : <p>Không có bài cần xử lý gần đây.</p>}
          </section>
          <section className="teacher-assignments__summary">
            <header><h2>Tổng quan</h2></header>
            <dl>
              <div><dt>Bài đã giao</dt><dd>{props.assignments.filter((item) => item.status !== 'DRAFT').length}</dd></div>
              <div><dt>Cần chấm</dt><dd>{props.assignments.reduce((sum, item) => item.status === 'DRAFT' ? sum : sum + item.needsGradingCount, 0)}</dd></div>
              <div><dt>Chưa nộp</dt><dd>{props.assignments.reduce((sum, item) => item.status === 'PUBLISHED' ? sum + Math.max(0, item.totalStudentCount - item.submittedCount) : sum, 0)}</dd></div>
            </dl>
          </section>
        </aside>
        </div>
      </div>
    </main>
  )
}
