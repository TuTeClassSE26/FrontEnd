import { useMemo, useState } from 'react'
import { Alert, Button, Empty, Pagination, Skeleton } from 'antd'
import {
  BarChartOutlined,
  CloseCircleOutlined,
  FileAddOutlined,
  TeamOutlined,
} from '@ant-design/icons'
import { AssignmentSourceChooserModal } from './AssignmentSourceChooserModal'
import {
  TeacherClassSelector,
  type TeacherClassFilterController,
  type TeacherOwnedClass,
} from '@/features/classes'
import type { TeacherAssignmentSummary } from '../../../types/assignment.types'
import type { TeacherExamImportDraft } from '../../../types/assignmentImport.types'
import { DeletedAssignmentRow, TeacherAssignmentTable } from './TeacherAssignmentTable'
import { TeacherAssignmentSearch, TeacherAssignmentSort, TeacherAssignmentStatusChips, type TeacherAssignmentSortOrder } from './TeacherAssignmentFilters'
import { matchesSearch, searchTokens } from '../../../utils/teacherAssignmentSearch'
import { AssignmentEmptyState } from '../../common/AssignmentEmptyState'
import './teacher-assignment-list.css'
import './teacher-assignment-theme.css'

export interface TeacherAssignmentListScreenProps {
  classes: TeacherOwnedClass[]
  selectedClassId: string | null
  assignments: TeacherAssignmentSummary[]
  deletedAssignments?: TeacherAssignmentSummary[]
  drafts: TeacherExamImportDraft[]
  classFilter: TeacherClassFilterController
  isAssignmentsLoading: boolean
  error: Error | null
  bankPath: string
  importPath: string
  aiGeneratePath: string
  onClassChange: (classId: string) => void
  onOpenDraft: (draft: TeacherExamImportDraft) => void
  onRestoreAssignment?: (assignmentId: string) => void
  openingDraftId: string | null
  draftOpenError: string | null
  onRetry: () => void
}

function ClassCardAvatar({ className, imageUrl }: { className: string; imageUrl: string | null }) {
  const [failed, setFailed] = useState(false)
  const showImage = Boolean(imageUrl) && !failed
  return (
    <div className={`teacher-assignments__class-avatar${showImage ? ' has-image' : ''}`}>
      {showImage
        ? <img src={imageUrl ?? undefined} alt="" onError={() => setFailed(true)} />
        : className.slice(0, 2).toUpperCase()}
    </div>
  )
}

export function TeacherAssignmentListScreen(props: TeacherAssignmentListScreenProps) {
  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false)
  const [isSourceChooserOpen, setIsSourceChooserOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState<TeacherAssignmentSortOrder>('newest')
  const [deletedPage, setDeletedPage] = useState(1)
  const selectedClass = props.classes.find((item) => item.classId === props.selectedClassId)
  const tokens = useMemo(() => searchTokens(searchQuery), [searchQuery])
  const isSearching = tokens.length > 0
  const searchedAssignments = useMemo(
    () => props.assignments.filter((item) => matchesSearch(tokens, item.title, item.session)),
    [props.assignments, tokens],
  )
  const searchedDrafts = useMemo(
    () => props.drafts.filter((draft) => matchesSearch(tokens, draft.examName, draft.session)),
    [props.drafts, tokens],
  )
  const visibleAssignments = useMemo(() => searchedAssignments.filter((item) => {
    if (statusFilter === 'deleted') return false
    if (statusFilter === 'draft') return item.status === 'DRAFT'
    if (statusFilter === 'needs-grading') return item.status !== 'DRAFT' && item.needsGradingCount > 0
    return true
  }), [searchedAssignments, statusFilter])
  const visibleDrafts = statusFilter === 'all' || statusFilter === 'draft' ? searchedDrafts : []
  const draftJobIds = new Set(props.drafts.map((draft) => draft.jobId))
  const draftCount = props.drafts.length + props.assignments.filter((item) => item.status === 'DRAFT' && (!item.importJobId || !draftJobIds.has(item.importJobId))).length
  const searchedDraftJobIds = new Set(searchedDrafts.map((draft) => draft.jobId))
  const chipCounts = {
    all: searchedAssignments.length + searchedDrafts.length,
    'needs-grading': searchedAssignments.filter((item) => item.status !== 'DRAFT' && item.needsGradingCount > 0).length,
    draft: searchedDrafts.length + searchedAssignments.filter((item) => item.status === 'DRAFT' && (!item.importJobId || !searchedDraftJobIds.has(item.importJobId))).length,
  }
  const visibleCount = visibleAssignments.length + visibleDrafts.length
  const deletedAssignments = props.deletedAssignments ?? []
  const deletedPageSize = 6
  const currentDeletedPage = Math.min(deletedPage, Math.max(1, Math.ceil(deletedAssignments.length / deletedPageSize)))
  return (
    <main className={`teacher-assignments${isClassDrawerOpen ? ' has-left-drawer' : ''}`}>
      <div className="teacher-assignments__content">
        <header className="teacher-assignments__header tc-page-header">
          <div className="teacher-assignments__heading">
            <TeacherClassSelector
              heading="Bài tập"
              subtitle="Quản lý đề, bài tập và tiến độ nộp bài của lớp."
              selectedClass={selectedClass}
              classes={props.classes}
              filter={props.classFilter}
              isOpen={isClassDrawerOpen}
              onOpen={() => setIsClassDrawerOpen(true)}
              onClose={() => setIsClassDrawerOpen(false)}
              onSelect={(classId) => {
                props.onClassChange(classId)
                setIsClassDrawerOpen(false)
              }}
            />
          </div>
          <div className="teacher-assignments__header-actions tc-page-header__actions">
            <button
              type="button"
              className={`teacher-assignments__create tc-page-header__btn tc-page-header__btn--primary${!props.selectedClassId ? ' is-disabled' : ''}`}
              disabled={!props.selectedClassId}
              onClick={() => setIsSourceChooserOpen(true)}
            >
              <FileAddOutlined /> Giao bài tập mới
            </button>
          </div>
        </header>

        <AssignmentSourceChooserModal
          open={isSourceChooserOpen}
          bankPath={props.bankPath}
          importPath={props.importPath}
          aiGeneratePath={props.aiGeneratePath}
          onClose={() => setIsSourceChooserOpen(false)}
        />

        {props.error && <Alert type="error" showIcon message="Không thể tải danh sách bài tập" description={props.error.message} action={<Button size="small" onClick={props.onRetry}>Thử lại</Button>} />}
        {props.draftOpenError && <Alert type="error" showIcon message="Không thể mở đề để chỉnh sửa" description={props.draftOpenError} />}
        <div className="teacher-assignments__layout">
        <section className="teacher-assignments__main-panel">
          <div className="teacher-assignments__toolbar">
            <div className="teacher-assignments__toolbar-title">
              <strong>Danh sách bài tập</strong>
              <span>{statusFilter === 'deleted' ? `${deletedAssignments.length} bài` : visibleCount === chipCounts.all ? `${visibleCount} bài` : `${visibleCount} / ${chipCounts.all} bài`}</span>
            </div>
          </div>
          <div className="teacher-assignments__controls">
            <div className="teacher-assignments__toolbar-controls">
              <TeacherAssignmentSearch value={searchQuery} onChange={setSearchQuery} />
              <TeacherAssignmentSort value={sortOrder} onChange={setSortOrder} />
            </div>
            <div className="teacher-assignments__filter-row">
              <TeacherAssignmentStatusChips status={statusFilter} counts={chipCounts} onStatusChange={setStatusFilter} />
              {(isSearching || statusFilter !== 'all') && <button type="button" className="teacher-assignments__clear" onClick={() => { setSearchQuery(''); setStatusFilter('all') }}><CloseCircleOutlined /> Xóa bộ lọc</button>}
            </div>
          </div>
          {props.isAssignmentsLoading
            ? <Skeleton active paragraph={{ rows: 8 }} />
            : !props.selectedClassId
              ? <Empty description="Chọn lớp để xem bài tập" />
              : statusFilter === 'deleted'
                ? deletedAssignments.length
                  ? <><div className="teacher-assignments__course-list">{deletedAssignments.slice((currentDeletedPage - 1) * deletedPageSize, currentDeletedPage * deletedPageSize).map((item) => <DeletedAssignmentRow key={item.assignmentId} assignment={item} onRestore={props.onRestoreAssignment ?? (() => undefined)} />)}</div>{deletedAssignments.length > deletedPageSize && <Pagination className="teacher-assignments__pagination" current={currentDeletedPage} pageSize={deletedPageSize} total={deletedAssignments.length} onChange={setDeletedPage} showSizeChanger={false} showTotal={(total, range) => `${range[0]}–${range[1]} / ${total} bài`} />}</>
                  : <div className="teacher-assignments__empty">Chưa có bài tập đã xóa.</div>
                : props.assignments.length === 0 && props.drafts.length === 0
                ? <AssignmentEmptyState />
                : visibleCount === 0 && (isSearching || statusFilter !== 'all')
                ? <Empty description={isSearching ? `Không tìm thấy bài khớp “${searchQuery.trim()}”` : 'Không có bài tập nào trong mục này'}>
                    <Button onClick={() => { setSearchQuery(''); setStatusFilter('all') }}>{isSearching ? 'Xoá tìm kiếm' : 'Xem tất cả'}</Button>
                  </Empty>
                : <TeacherAssignmentTable key={`${props.selectedClassId}-${statusFilter}-${searchQuery}-${sortOrder}`} sortOrder={sortOrder} assignments={visibleAssignments} drafts={visibleDrafts} openingDraftId={props.openingDraftId} onOpenDraft={props.onOpenDraft} searchTokens={tokens} />}
        </section>
        <aside className="teacher-assignments__sidebar">
          {selectedClass && <section className="teacher-assignments__class-card">
            <ClassCardAvatar key={selectedClass.classId} className={selectedClass.className} imageUrl={selectedClass.imageUrl} />
            <div><span>Lớp đang chọn</span><h2 title={selectedClass.className}>{selectedClass.className}</h2><p><TeamOutlined /> {selectedClass.studentCount} học viên</p></div>
          </section>}
          <section className="teacher-assignments__overview-card">
            <header><BarChartOutlined /><h2>Tình hình lớp</h2></header>
            <dl>
              <div><dt>Bài đã giao</dt><dd>{props.assignments.filter((item) => item.status !== 'DRAFT').length}</dd></div>
              <div><dt>Bản nháp</dt><dd>{draftCount}</dd></div>
              <div><dt>Cần chấm</dt><dd>{props.assignments.reduce((sum, item) => item.status === 'DRAFT' ? sum : sum + item.needsGradingCount, 0)}</dd></div>
            </dl>
          </section>
        </aside>
        </div>
      </div>
    </main>
  )
}
