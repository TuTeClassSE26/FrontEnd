import { useMemo, useState } from 'react'
import { Alert, Button, Empty, Skeleton, Tabs } from 'antd'
import {
  FileAddOutlined,
  PlusOutlined,
  TeamOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { Link } from 'react-router-dom'
import type { TeacherOwnedClass } from '@/features/classes'
import { ClassSwitcher } from '@/shared/components/ClassSwitcher/ClassSwitcher'
import type { TeacherAssignmentSummary } from '../../../types/assignment.types'
import { AssignmentRow, TeacherAssignmentTable } from './TeacherAssignmentTable'
import { TeacherAssignmentFilters } from './TeacherAssignmentFilters'
import { AssignmentEmptyState } from '../../common/AssignmentEmptyState'
import { AssignmentStatusBadge } from '../../common/AssignmentStatusBadge'
import './teacher-assignment-list.css'

export interface TeacherAssignmentListScreenProps {
  classes: TeacherOwnedClass[]
  selectedClassId: string | null
  assignments: TeacherAssignmentSummary[]
  isClassesLoading: boolean
  classesError: Error | null
  isAssignmentsLoading: boolean
  error: Error | null
  importPath: string
  createClassPath: string
  onClassChange: (classId: string) => void
  onRetry: () => void
}

export function TeacherAssignmentListScreen(props: TeacherAssignmentListScreenProps) {
  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const selectedClass = props.classes.find((item) => item.classId === props.selectedClassId)
  const classSwitcherItems = props.classes.map((item) => ({
    id: item.classId,
    name: item.className,
    meta: `${item.studentCount} học viên`,
    imageUrl: item.imageUrl,
    tone: item.tone,
    status: item.status === 'Completed' ? 'completed' as const : 'active' as const,
    statusLabel: item.status === 'Completed' ? 'Đã kết thúc' : 'Đang hoạt động',
  }))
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
  const courseAssignments = visibleAssignments.filter((item) => !item.sessionId)
  const urgent = props.assignments
    .filter((item) => item.status !== 'DRAFT' && item.deadline && new Date(item.deadline).getTime() > Date.now())
    .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())
    .slice(0, 3)
  const tabItems = [
    {
      key: 'session',
      label: 'Theo buổi',
      children: <TeacherAssignmentTable assignments={visibleAssignments} />,
    },
    {
      key: 'course',
      label: 'Bài tập môn học',
      children: courseAssignments.length
        ? <div className="teacher-assignments__course-list">{courseAssignments.map((item) => <AssignmentRow key={item.assignmentId} assignment={item} />)}</div>
        : <div className="teacher-assignments__empty">Chưa có bài tập toàn môn phù hợp bộ lọc.</div>,
    },
  ]

  return (
    <main className={`teacher-assignments${isClassDrawerOpen ? ' has-left-drawer' : ''}`}>
      <div className="teacher-assignments__content">
        <header className="teacher-assignments__header">
          <div className="teacher-assignments__heading">
            <ClassSwitcher
              heading="Bài tập"
              drawerTitle="Lớp của tôi"
              subtitle="Quản lý đề, bài tập và tiến độ nộp bài của lớp."
              selectedName={selectedClass?.className ?? 'Chọn lớp'}
              selectedId={props.selectedClassId ?? ''}
              items={classSwitcherItems}
              isOpen={isClassDrawerOpen}
              isLoading={props.isClassesLoading}
              error={props.classesError}
              emptyMessage="Bạn chưa có lớp học nào."
              variant="overlay"
              action={{ label: 'Thêm lớp', icon: <PlusOutlined />, to: props.createClassPath }}
              onOpen={() => setIsClassDrawerOpen(true)}
              onClose={() => setIsClassDrawerOpen(false)}
              onRetry={props.onRetry}
              onSelect={(classId) => {
                props.onClassChange(classId)
                setIsClassDrawerOpen(false)
              }}
            />
          </div>
          <div className="teacher-assignments__header-actions">
            <Link className={`teacher-assignments__create${!props.selectedClassId ? ' is-disabled' : ''}`} to={props.selectedClassId ? props.importPath : '#'} aria-disabled={!props.selectedClassId}>
              <FileAddOutlined /> Giao bài tập mới
            </Link>
          </div>
        </header>

        {props.error && <Alert type="error" showIcon message="Không thể tải danh sách bài tập" description={props.error.message} action={<Button size="small" onClick={props.onRetry}>Thử lại</Button>} />}
        <div className="teacher-assignments__layout">
        <section className="teacher-assignments__main-panel">
          <div className="teacher-assignments__toolbar">
            <div><strong>Danh sách bài tập</strong><span>{visibleAssignments.length} bài</span></div>
            <TeacherAssignmentFilters status={statusFilter} sort={sortBy} onStatusChange={setStatusFilter} onSortChange={setSortBy} />
          </div>
          {props.isAssignmentsLoading
            ? <Skeleton active paragraph={{ rows: 8 }} />
            : !props.selectedClassId
              ? <Empty description="Chọn lớp để xem bài tập" />
              : props.assignments.length === 0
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
