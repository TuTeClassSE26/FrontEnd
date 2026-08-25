import { useMemo, useState } from 'react'
import { Alert, Button, Empty, Select, Skeleton, Tabs } from 'antd'
import {
  FileAddOutlined,
  FilterOutlined,
  PlusOutlined,
  SortAscendingOutlined,
  TeamOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { Link } from 'react-router-dom'
import type { TeacherOwnedClass } from '@/features/classes'
import { ClassSwitcher } from '@/shared/components/ClassSwitcher/ClassSwitcher'
import type { TeacherAssignmentSummary } from '../../types/assignment.types'
import { AssignmentRow, AssignmentSessionList } from './AssignmentSessionList'
import './assignment-list.css'

interface TeacherAssignmentOverviewProps {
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

export function TeacherAssignmentOverview(props: TeacherAssignmentOverviewProps) {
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
      if (statusFilter === 'needs-grading') return item.needsGradingCount > 0
      if (statusFilter === 'missing') return item.submittedCount < item.totalStudentCount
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
      return (b.lesson?.lessonNumber ?? 0) - (a.lesson?.lessonNumber ?? 0)
    })
  }, [props.assignments, sortBy, statusFilter])
  const courseAssignments = visibleAssignments.filter((item) => !item.lessonId)
  const urgent = props.assignments
    .filter((item) => item.deadline && new Date(item.deadline).getTime() > Date.now())
    .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())
    .slice(0, 3)
  const tabItems = [
    {
      key: 'session',
      label: 'Theo buổi',
      children: <AssignmentSessionList assignments={visibleAssignments} />,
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
              selectedName={selectedClass?.className ?? 'Chọn lớp'}
              selectedId={props.selectedClassId ?? ''}
              items={classSwitcherItems}
              isOpen={isClassDrawerOpen}
              isLoading={props.isClassesLoading}
              error={props.classesError}
              emptyMessage="Bạn chưa có lớp học nào."
              variant="push"
              action={{ label: 'Thêm lớp', icon: <PlusOutlined />, to: props.createClassPath }}
              onOpen={() => setIsClassDrawerOpen(true)}
              onClose={() => setIsClassDrawerOpen(false)}
              onRetry={props.onRetry}
              onSelect={(classId) => {
                props.onClassChange(classId)
                setIsClassDrawerOpen(false)
              }}
            />
            <p>Quản lý đề, bài tập và tiến độ nộp bài của lớp.</p>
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
            <div>
              <Select
                prefix={<FilterOutlined />}
                aria-label="Lọc bài tập"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: 'all', label: 'Tất cả trạng thái' },
                  { value: 'needs-grading', label: 'Cần chấm' },
                  { value: 'missing', label: 'Có học sinh chưa nộp' },
                  { value: 'closed', label: 'Đã đóng' },
                ]}
              />
              <Select
                prefix={<SortAscendingOutlined />}
                aria-label="Sắp xếp bài tập"
                value={sortBy}
                onChange={setSortBy}
                options={[
                  { value: 'newest', label: 'Buổi mới nhất' },
                  { value: 'deadline', label: 'Hạn gần nhất' },
                  { value: 'name', label: 'Tên A–Z' },
                ]}
              />
            </div>
          </div>
          {props.isAssignmentsLoading
            ? <Skeleton active paragraph={{ rows: 8 }} />
            : !props.selectedClassId
              ? <Empty description="Chọn lớp để xem bài tập" />
              : <Tabs defaultActiveKey="session" items={tabItems} />}
        </section>
        <aside className="teacher-assignments__sidebar">
          {selectedClass && <section className="teacher-assignments__class-card">
            <div className="teacher-assignments__class-avatar">{selectedClass.className.slice(0, 2).toUpperCase()}</div>
            <div><span>Lớp đang chọn</span><h2>{selectedClass.className}</h2><p><TeamOutlined /> {selectedClass.studentCount} học viên</p></div>
          </section>}
          <section>
            <header><h2>Sắp cần xử lý</h2><WarningOutlined /></header>
            {urgent.length ? urgent.map((item) => (
              <article key={item.assignmentId}>
                <strong>{item.title}</strong>
                <span>{item.needsGradingCount ? `${item.needsGradingCount} bài cần chấm` : `${item.totalStudentCount - item.submittedCount} học sinh chưa nộp`}</span>
              </article>
            )) : <p>Không có bài cần xử lý gần đây.</p>}
          </section>
          <section className="teacher-assignments__summary">
            <header><h2>Tổng quan</h2></header>
            <dl>
              <div><dt>Bài đã giao</dt><dd>{props.assignments.length}</dd></div>
              <div><dt>Cần chấm</dt><dd>{props.assignments.reduce((sum, item) => sum + item.needsGradingCount, 0)}</dd></div>
              <div><dt>Chưa nộp</dt><dd>{props.assignments.reduce((sum, item) => sum + Math.max(0, item.totalStudentCount - item.submittedCount), 0)}</dd></div>
            </dl>
          </section>
        </aside>
        </div>
      </div>
    </main>
  )
}
