import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CheckCircleFilled,
  ExclamationCircleFilled,
  FileTextFilled,
  InboxOutlined,
  MoreOutlined,
  PlayCircleFilled,
  PlusOutlined,
  ProfileFilled,
  SearchOutlined,
  SwapOutlined,
} from '@ant-design/icons'
import { Alert, Avatar, Button, Dropdown, Empty, Input, Modal, Progress, Select, Table, Tooltip } from 'antd'
import type { ColumnsType, TableProps } from 'antd/es/table'
import type { SortOrder } from 'antd/es/table/interface'
import { pickDefaultTeacherClass, TeacherClassSelector, useTeacherClasses, useTeacherClassFilter } from '@/features/classes'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { resolveAvatarUrl } from '@/shared/utils/avatar'
import { useTeacherLearningPathList } from '../../hooks/useLearningPathQueries'
import type { LearningPathStatus, LearningPathTracking } from '../../types/learningPathApi.types'
import { timeAgo } from '../../utils/learningPathPresentation'
import { PathStatusPills } from './PathStatusPills'
import { TeacherLearningPathBulkForm } from './TeacherLearningPathBulkForm'
import { TeacherLearningPathCreateForm } from './TeacherLearningPathCreateForm'
import { TeacherLearningPathStudentPicker, type PickIntent } from './TeacherLearningPathStudentPicker'
import { TeacherLearningPathDetail } from './TeacherLearningPathDetail'
import '../../pages/learning-path-live.css'

type StatusFilter = 'ALL' | 'ATTENTION' | LearningPathStatus

interface Opened {
  pathId: string
  classId: string
  studentId: string
}

interface CreateTarget {
  classId?: string
  studentIds: string[]
  names: Record<string, string>
  /** Set by the quick picks: the next step opens on lessons to improve or on an advanced path. */
  intent?: PickIntent
  /** pick = class + students; single = the detailed form of one student; bulk = one setting for several students. */
  step: 'pick' | 'single' | 'bulk'
}

function matchesStatus(row: LearningPathTracking, filter: StatusFilter) {
  if (filter === 'ALL') return true
  if (filter === 'ATTENTION') return row.needsAttention
  return row.summary.status === filter
}

/** Decorative corner art of the header (graduation cap on books). */
function HeaderArt() {
  return <img className="lp-mgr-art" src="/assets/learning-path/header-art.webp" alt="" aria-hidden="true" draggable={false} />
}

const PAGE_SIZE = 15

type SortKey = 'created' | 'student' | 'progress' | 'attention' | 'last'

const sortOptions: { value: SortKey; label: string }[] = [
  { value: 'created', label: 'Ngày tạo' },
  { value: 'student', label: 'Tên học sinh' },
  { value: 'progress', label: 'Tiến độ' },
  { value: 'attention', label: 'Cần chú ý trước' },
  { value: 'last', label: 'Học gần nhất' },
]

/** Sort that each stat card switches the dropdown to (the first card, "all", restores the default). */
const statCardSort = {
  ALL: 'created',
  PUBLISHED: 'progress',
  ATTENTION: 'attention',
  COMPLETED: 'created',
  DRAFT: 'created',
  ARCHIVED: 'created',
} as const satisfies Record<string, SortKey>

const byNewest = (a: LearningPathTracking, b: LearningPathTracking) => b.summary.createdAt.localeCompare(a.summary.createdAt)
const attentionScore = (r: LearningPathTracking) => (r.failedCheckpoints > 0 ? 4 : 0) + (r.behindActivities > 0 ? 2 : 0) + (r.needsAttention ? 1 : 0)

/** Natural order of each option: newest first, A→Z, lowest progress first, most urgent first, most recent study first. */
const sortComparators: Record<SortKey, (a: LearningPathTracking, b: LearningPathTracking) => number> = {
  created: byNewest,
  student: (a, b) => a.studentName.localeCompare(b.studentName, 'vi') || byNewest(a, b),
  progress: (a, b) => a.summary.progressPercent - b.summary.progressPercent || byNewest(a, b),
  attention: (a, b) => attentionScore(b) - attentionScore(a) || byNewest(a, b),
  last: (a, b) => (b.lastActivityAt ?? '').localeCompare(a.lastActivityAt ?? '') || byNewest(a, b),
}

function heroTitle(text: string) {
  return (
    <span className="lp-detail-title">
      <img src="/assets/learning-path/roadmap-icon.svg" alt="" width={40} height={40} /> {text}
    </span>
  )
}

function initial(name: string) {
  return name.trim().split(/\s+/).at(-1)?.[0]?.toUpperCase() ?? 'H'
}

/**
 * /teacher/learning-path — the paths of one class (chosen with the class switcher, like the other teacher pages, and
 * kept in ?classId=), how far each student got, and who fell behind. The stat cards are the status filter.
 */
export function TeacherLearningPathManager() {
  const classes = useTeacherClasses()
  const classFilter = useTeacherClassFilter()
  const [params, setParams] = useSearchParams()
  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false)
  const requestedClassId = params.get('classId')
  const classId = classes.data?.some((c) => c.classId === requestedClassId)
    ? (requestedClassId ?? undefined)
    : pickDefaultTeacherClass(classes.data)?.classId
  const selectedClass = classes.data?.find((c) => c.classId === classId) ?? null
  const selectClass = (next: string, replace = false) =>
    setParams(
      (current) => {
        const copy = new URLSearchParams(current)
        copy.set('classId', next)
        return copy
      },
      { replace },
    )
  useEffect(() => {
    if (classId && requestedClassId !== classId) selectClass(classId, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, requestedClassId])
  const [status, setStatus] = useState<StatusFilter>('ALL')
  const [search, setSearch] = useState('')
  const [opened, setOpened] = useState<Opened | null>(null)
  const [create, setCreate] = useState<CreateTarget | null>(null)
  const list = useTeacherLearningPathList({ classId }, { enabled: Boolean(classId) })

  const rows = useMemo(() => list.data ?? [], [list.data])
  const openedRow = opened ? rows.find((r) => r.summary.learningPathId === opened.pathId) : undefined
  const openedStudent = openedRow
    ? {
        name: openedRow.studentName,
        avatarUrl: resolveAvatarUrl(openedRow.studentAvatarUrl) ?? undefined,
        completedStages: openedRow.completedStages,
        totalStages: openedRow.totalStages,
      }
    : undefined
  const stats = useMemo(
    () => ({
      total: rows.length,
      running: rows.filter((r) => r.summary.status === 'PUBLISHED').length,
      attention: rows.filter((r) => r.needsAttention).length,
      completed: rows.filter((r) => r.summary.status === 'COMPLETED').length,
      drafts: rows.filter((r) => r.summary.status === 'DRAFT').length,
      archived: rows.filter((r) => r.summary.status === 'ARCHIVED').length,
    }),
    [rows],
  )
  const [sortKey, setSortKey] = useState<SortKey>('created')
  const [reversed, setReversed] = useState(false)
  const visible = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase('vi')
    const filtered = rows.filter(
      (r) =>
        matchesStatus(r, status) &&
        (!needle ||
          r.studentName.toLocaleLowerCase('vi').includes(needle) ||
          r.summary.title.toLocaleLowerCase('vi').includes(needle)),
    )
    const sorted = filtered.sort(sortComparators[sortKey])
    return reversed ? sorted.reverse() : sorted
  }, [rows, status, search, sortKey, reversed])

  /** Header arrow of a sortable column: shown only while that column is the active sort; `natural` is the dropdown's own direction. */
  const columnOrder = (key: SortKey, natural: 'ascend' | 'descend'): SortOrder | null => {
    if (sortKey !== key) return null
    if (!reversed) return natural
    return natural === 'ascend' ? 'descend' : 'ascend'
  }
  /** Clicking a column header drives the same state as the "Sắp xếp theo" dropdown; the third click goes back to the default. */
  const onTableChange: TableProps<LearningPathTracking>['onChange'] = (_pagination, _filters, sorter) => {
    const active = Array.isArray(sorter) ? sorter[0] : sorter
    const key = active?.columnKey as SortKey | undefined
    if (!key || !active.order) {
      setSortKey('created')
      setReversed(false)
      return
    }
    setSortKey(key)
    setReversed(active.order !== (key === 'last' ? 'descend' : 'ascend'))
  }

  const open = (row: LearningPathTracking) =>
    setOpened({ pathId: row.summary.learningPathId, classId: row.summary.classId, studentId: row.summary.studentId })

  const columns: ColumnsType<LearningPathTracking> = [
    {
      title: 'Học sinh',
      key: 'student',
      width: 220,
      sorter: true,
      sortOrder: columnOrder('student', 'ascend'),
      render: (_, row) => (
        <span className="lp-mgr-student">
          <Avatar size={40} src={resolveAvatarUrl(row.studentAvatarUrl) ?? undefined}>
            {initial(row.studentName)}
          </Avatar>
          <b>{row.studentName}</b>
        </span>
      ),
    },
    {
      title: 'Lộ trình',
      key: 'path',
      render: (_, row) => (
        <b className="lp-mgr-path-title" title={row.summary.title}>{row.summary.title}</b>
      ),
    },
    {
      title: 'Tiến độ',
      key: 'progress',
      width: 260,
      sorter: true,
      sortOrder: columnOrder('progress', 'ascend'),
      render: (_, row) => <Progress percent={Math.round(row.summary.progressPercent)} size="small" />,
    },
    {
      title: 'Trạng thái',
      key: 'schedule',
      width: 240,
      render: (_, row) => <PathStatusPills row={row} />,
    },
    {
      title: 'Học gần nhất',
      key: 'last',
      width: 130,
      sorter: true,
      sortOrder: columnOrder('last', 'descend'),
      render: (_, row) => (
        <span className="lp-live-muted">{row.summary.status === 'DRAFT' ? '—' : timeAgo(row.lastActivityAt)}</span>
      ),
    },
    {
      title: '',
      key: 'actions',
      width: 48,
      align: 'right',
      render: (_, row) => (
        // The whole row already opens the path; the menu is the visible affordance for it.
        <span onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
          <Dropdown
            trigger={['click']}
            menu={{ items: [{ key: 'open', label: 'Xem chi tiết' }], onClick: () => open(row) }}
          >
            <Button type="text" shape="circle" icon={<MoreOutlined />} aria-label={`Thao tác với lộ trình của ${row.studentName}`} />
          </Dropdown>
        </span>
      ),
    },
  ]

  const statCards: { key: StatusFilter; label: string; value: number; tone: string; icon: ReactNode; warn?: boolean }[] = [
    { key: 'ALL', label: 'Tổng lộ trình', value: stats.total, tone: 'total', icon: <ProfileFilled /> },
    { key: 'PUBLISHED', label: 'Đang học', value: stats.running, tone: 'running', icon: <PlayCircleFilled /> },
    { key: 'ATTENTION', label: 'Cần chú ý', value: stats.attention, tone: 'attention', icon: <ExclamationCircleFilled />, warn: stats.attention > 0 },
    { key: 'COMPLETED', label: 'Hoàn thành', value: stats.completed, tone: 'done', icon: <CheckCircleFilled /> },
    { key: 'DRAFT', label: 'Nháp chưa gửi', value: stats.drafts, tone: 'draft', icon: <FileTextFilled /> },
    { key: 'ARCHIVED', label: 'Lưu trữ', value: stats.archived, tone: 'archive', icon: <InboxOutlined /> },
  ]

  return (
    <div className={`lp-live lp-live-page lp-mgr${isClassDrawerOpen ? ' has-left-drawer' : ''}`}>
      <header className="lp-live-list-head tc-page-header">
        <div>
          <TeacherClassSelector
            heading="Lộ trình"
            subtitle="Lộ trình học riêng của từng học sinh."
            selectedClass={selectedClass}
            classes={classes.data ?? []}
            filter={classFilter}
            isOpen={isClassDrawerOpen}
            onOpen={() => setIsClassDrawerOpen(true)}
            onClose={() => setIsClassDrawerOpen(false)}
            onSelect={(next) => {
              selectClass(next)
              setIsClassDrawerOpen(false)
            }}
          />
        </div>
        <HeaderArt />
        <div className="tc-page-header__actions">
          <Button
            type="primary"
            icon={<PlusOutlined />}
            disabled={!classId}
            onClick={() => setCreate({ classId, studentIds: [], names: {}, step: 'pick' })}
          >
            Tạo lộ trình
          </Button>
        </div>
      </header>

      <div className="lp-mgr-stats">
        {statCards.map((card) => (
          <button
            key={card.key}
            type="button"
            aria-pressed={status === card.key}
            className={`lp-mgr-stat tone-${card.tone}${status === card.key ? ' is-active' : ''}${card.warn ? ' is-warn' : ''}`}
            onClick={() => {
              setStatus(card.key)
              setSortKey(statCardSort[card.key])
              setReversed(false)
            }}
          >
            <span className="lp-mgr-stat-icon" aria-hidden="true">{card.icon}</span>
            <span className="lp-mgr-stat-text">
              <span className="lp-mgr-stat-label">{card.label}</span>
              <span className="lp-mgr-stat-value">{card.value}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="lp-mgr-filters">
        <Input
          allowClear
          size="large"
          prefix={<SearchOutlined />}
          placeholder="Tìm học sinh hoặc tên lộ trình"
          aria-label="Tìm học sinh hoặc tên lộ trình"
          className="lp-mgr-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select<SortKey>
          size="large"
          className="lp-mgr-sort"
          aria-label="Sắp xếp theo"
          value={sortKey}
          onChange={(next) => {
            setSortKey(next)
            setReversed(false)
          }}
          options={sortOptions}
        />
        <Tooltip title={reversed ? 'Đang đảo ngược thứ tự' : 'Đảo ngược thứ tự'}>
          <Button
            size="large"
            className={`lp-mgr-sort-reverse${reversed ? ' is-active' : ''}`}
            icon={<SwapOutlined rotate={90} />}
            aria-label="Đảo ngược thứ tự sắp xếp"
            aria-pressed={reversed}
            onClick={() => setReversed((v) => !v)}
          />
        </Tooltip>
      </div>

      {!classes.isLoading && !classId ? (
        <Empty description="Bạn chưa có lớp nào." />
      ) : list.isError ? (
        <Alert type="error" showIcon message={getApiErrorMessage(list.error, 'Không tải được danh sách lộ trình.')} />
      ) : (
        <Table<LearningPathTracking>
          rowKey={(row) => row.summary.learningPathId}
          columns={columns}
          dataSource={visible}
          loading={classes.isLoading || list.isLoading}
          onChange={onTableChange}
          tableLayout="fixed"
          scroll={{ x: 1000 }}
          pagination={{ pageSize: PAGE_SIZE, hideOnSinglePage: true, showSizeChanger: false }}
          rowClassName={() => 'lp-mgr-row'}
          onRow={(row) => ({
            onClick: () => open(row),
            onKeyDown: (event) => {
              if (event.key === 'Enter') open(row)
            },
            tabIndex: 0,
            'aria-label': `Mở lộ trình ${row.summary.title} của ${row.studentName}`,
          })}
          locale={{
            triggerAsc: 'Nhấn để sắp xếp',
            triggerDesc: 'Nhấn để sắp xếp',
            cancelSort: 'Nhấn để sắp xếp',
            emptyText: (
              <Empty
                description={
                  rows.length === 0 ? 'Chưa có lộ trình nào. Bấm "Tạo lộ trình" để bắt đầu.' : 'Không có lộ trình khớp bộ lọc.'
                }
              />
            ),
          }}
        />
      )}

      {/* Above the create modal: a path created in bulk opens on top of the results. */}
      <Modal
        open={Boolean(opened)}
        width={1120}
        style={{ top: 24 }}
        styles={{ body: { maxHeight: 'calc(100vh - 150px)', overflowY: 'auto' } }}
        zIndex={1100}
        footer={null}
        destroyOnClose
        rootClassName="lp-detail-modal lp-hero-modal"
        title={heroTitle('Chi tiết lộ trình')}
        onCancel={() => setOpened(null)}
      >
        {opened && (
          <div className="lp-live">
            <TeacherLearningPathDetail
              pathId={opened.pathId}
              classId={opened.classId}
              studentId={opened.studentId}
              student={openedStudent}
              onBack={() => setOpened(null)}
            />
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(create)}
        width={create?.step === 'pick' ? 1120 : 1040}
        style={{ top: 24 }}
        styles={{ body: { maxHeight: 'calc(100vh - 150px)', overflowY: 'auto' } }}
        destroyOnClose
        rootClassName="lp-modal lp-hero-modal"
        maskClosable={create?.step === 'pick'}
        title={heroTitle(
          create?.step === 'single'
            ? `Tạo lộ trình cho ${create.names[create.studentIds[0]] ?? 'học sinh'}`
            : create?.step === 'bulk'
              ? `Tạo lộ trình cho ${create.studentIds.length} học sinh`
              : 'Tạo lộ trình',
        )}
        onCancel={() => setCreate(null)}
        footer={
          create?.step === 'pick'
            ? [
                <span key="count" className="lp-live-muted lp-picker-count">
                  {create.studentIds.length > 0 ? `Đã chọn ${create.studentIds.length} học sinh` : ''}
                </span>,
                <Button key="cancel" onClick={() => setCreate(null)}>
                  Huỷ
                </Button>,
                <Button
                  key="next"
                  type="primary"
                  disabled={!create.classId || create.studentIds.length === 0}
                  onClick={() => setCreate((c) => (c ? { ...c, step: c.studentIds.length === 1 ? 'single' : 'bulk' } : c))}
                >
                  {create.studentIds.length > 1 ? `Tiếp tục với ${create.studentIds.length} học sinh` : 'Tiếp tục'}
                </Button>,
              ]
            : null
        }
      >
        {create?.step === 'pick' && (
          <div className="lp-live-form-section">
            {create.classId && (
              <TeacherLearningPathStudentPicker
                classId={create.classId}
                paths={rows}
                selected={create.studentIds}
                // Ticking by hand keeps the intent of the last quick pick.
                onChange={(studentIds, names, intent) => setCreate((c) => (c ? { ...c, studentIds, names, intent: intent ?? c.intent } : c))}
              />
            )}
          </div>
        )}
        {create?.step === 'single' && create.classId && (
          <div className="lp-live">
            <TeacherLearningPathCreateForm
              classId={create.classId}
              studentId={create.studentIds[0]}
              studentName={create.names[create.studentIds[0]] ?? 'học sinh'}
              advanced={create.intent === 'ADVANCE'}
              onCancel={() => setCreate((c) => (c ? { ...c, step: 'pick' } : c))}
              onCreated={(pathId) => {
                const target = { pathId, classId: create.classId!, studentId: create.studentIds[0] }
                setCreate(null)
                setOpened(target)
              }}
            />
          </div>
        )}
        {create?.step === 'bulk' && create.classId && (
          <div className="lp-live">
            <TeacherLearningPathBulkForm
              classId={create.classId}
              studentIds={create.studentIds}
              names={create.names}
              intent={create.intent}
              onBack={() => setCreate((c) => (c ? { ...c, step: 'pick' } : c))}
              onDone={() => setCreate(null)}
              onOpen={(pathId, studentId) => setOpened({ pathId, classId: create.classId!, studentId })}
            />
          </div>
        )}
      </Modal>
    </div>
  )
}
