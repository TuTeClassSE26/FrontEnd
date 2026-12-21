import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PlusOutlined, SearchOutlined } from '@ant-design/icons'
import { Alert, Avatar, Button, Drawer, Empty, Input, Modal, Progress, Table, Tag, Tooltip } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { pickDefaultTeacherClass, TeacherClassSelector, useTeacherClasses, useTeacherClassFilter } from '@/features/classes'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { resolveAvatarUrl } from '@/shared/utils/avatar'
import { useTeacherLearningPathList } from '../../hooks/useLearningPathQueries'
import type { LearningPathStatus, LearningPathTracking } from '../../types/learningPathApi.types'
import {
  formatPercent,
  formatShortDate,
  pathStatusColor,
  pathStatusLabel,
  timeAgo,
} from '../../utils/learningPathPresentation'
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

function scheduleTag(row: LearningPathTracking) {
  switch (row.summary.status) {
    case 'DRAFT':
      return <Tag>Chưa công bố</Tag>
    case 'COMPLETED':
      return <Tag color="success">Đã xong</Tag>
    case 'ARCHIVED':
      return <Tag>Đã lưu trữ</Tag>
    default:
      return row.behindActivities > 0 ? (
        <Tag color="warning">Chậm {row.behindActivities} hoạt động</Tag>
      ) : (
        <Tag color="success">Đúng tiến độ</Tag>
      )
  }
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
  const visible = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase('vi')
    return rows.filter(
      (r) =>
        matchesStatus(r, status) &&
        (!needle ||
          r.studentName.toLocaleLowerCase('vi').includes(needle) ||
          r.summary.title.toLocaleLowerCase('vi').includes(needle)),
    )
  }, [rows, status, search])

  const open = (row: LearningPathTracking) =>
    setOpened({ pathId: row.summary.learningPathId, classId: row.summary.classId, studentId: row.summary.studentId })

  const columns: ColumnsType<LearningPathTracking> = [
    {
      title: 'Học sinh',
      key: 'student',
      width: 220,
      sorter: (a, b) => a.studentName.localeCompare(b.studentName, 'vi'),
      render: (_, row) => (
        <span className="lp-mgr-student">
          <Avatar size={32} src={resolveAvatarUrl(row.studentAvatarUrl) ?? undefined}>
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
        <span className="lp-mgr-stack">
          <b>{row.summary.title}</b>
          <span className="lp-live-tags">
            <Tag color={pathStatusColor[row.summary.status]}>{pathStatusLabel[row.summary.status]}</Tag>
            <span className="lp-live-muted">
              {formatShortDate(row.summary.startDate)} → {row.summary.endDate ? formatShortDate(row.summary.endDate) : '—'}
            </span>
          </span>
        </span>
      ),
    },
    {
      title: 'Tiến độ',
      key: 'progress',
      width: 210,
      sorter: (a, b) => a.summary.progressPercent - b.summary.progressPercent,
      render: (_, row) => (
        <span className="lp-mgr-stack">
          <Progress percent={Math.round(row.summary.progressPercent)} size="small" />
          <span className="lp-live-muted">
            {row.summary.completedActivities}/{row.summary.totalActivities} hoạt động · chặng {row.completedStages}/{row.totalStages}
          </span>
        </span>
      ),
    },
    {
      title: 'Lịch / kết quả',
      key: 'schedule',
      width: 200,
      render: (_, row) => (
        <span className="lp-mgr-stack">
          <span className="lp-live-tags">
            {scheduleTag(row)}
            {row.failedCheckpoints > 0 && (
              <Tooltip title="Không đạt checkpoint sau số lần làm cho phép; hệ thống đã thêm buổi bổ sung.">
                <Tag color="error">Trượt {row.failedCheckpoints} checkpoint</Tag>
              </Tooltip>
            )}
          </span>
          <span className="lp-live-muted">Điểm TB: {formatPercent(row.averageScorePercent)}</span>
        </span>
      ),
    },
    {
      title: 'Học gần nhất',
      key: 'last',
      width: 130,
      sorter: (a, b) => (a.lastActivityAt ?? '').localeCompare(b.lastActivityAt ?? ''),
      render: (_, row) => (
        <span className="lp-live-muted">{row.summary.status === 'DRAFT' ? '—' : timeAgo(row.lastActivityAt)}</span>
      ),
    },
  ]

  const statCards: { key: StatusFilter; label: string; value: number; warn?: boolean }[] = [
    { key: 'ALL', label: 'Tổng lộ trình', value: stats.total },
    { key: 'PUBLISHED', label: 'Đang học', value: stats.running },
    { key: 'ATTENTION', label: 'Cần chú ý', value: stats.attention, warn: stats.attention > 0 },
    { key: 'COMPLETED', label: 'Hoàn thành', value: stats.completed },
    { key: 'DRAFT', label: 'Nháp chưa gửi', value: stats.drafts },
    { key: 'ARCHIVED', label: 'Lưu trữ', value: stats.archived },
  ]

  return (
    <div className={`lp-live lp-live-page lp-mgr${isClassDrawerOpen ? ' has-left-drawer' : ''}`}>
      <header className="lp-live-list-head tc-page-header">
        <div>
          <TeacherClassSelector
            heading="Lộ trình"
            subtitle="Lộ trình học riêng của từng học sinh: tiến độ, ai chậm lịch và ai cần hỗ trợ."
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
            className={`lp-mgr-stat${status === card.key ? ' is-active' : ''}${card.warn ? ' is-warn' : ''}`}
            onClick={() => setStatus(card.key)}
          >
            <span className="lp-mgr-stat-value">{card.value}</span>
            <span className="lp-live-muted">{card.label}</span>
          </button>
        ))}
      </div>

      <div className="lp-mgr-filters">
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Tìm học sinh hoặc tên lộ trình"
          aria-label="Tìm học sinh hoặc tên lộ trình"
          className="lp-mgr-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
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
          scroll={{ x: 900 }}
          pagination={{ pageSize: 20, hideOnSinglePage: true }}
          rowClassName={(row) => (row.needsAttention ? 'lp-mgr-row is-attention' : 'lp-mgr-row')}
          onRow={(row) => ({
            onClick: () => open(row),
            onKeyDown: (event) => {
              if (event.key === 'Enter') open(row)
            },
            tabIndex: 0,
            'aria-label': `Mở lộ trình ${row.summary.title} của ${row.studentName}`,
          })}
          locale={{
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
      <Drawer open={Boolean(opened)} width={980} zIndex={1100} destroyOnClose rootClassName="lp-detail-drawer" title="Chi tiết lộ trình" onClose={() => setOpened(null)}>
        {opened && (
          <div className="lp-live">
            <TeacherLearningPathDetail
              pathId={opened.pathId}
              classId={opened.classId}
              studentId={opened.studentId}
              onBack={() => setOpened(null)}
            />
          </div>
        )}
      </Drawer>

      <Modal
        open={Boolean(create)}
        width={create?.step === 'pick' ? 900 : 980}
        destroyOnClose
        rootClassName="lp-modal"
        maskClosable={create?.step === 'pick'}
        title={
          create?.step === 'single'
            ? `Tạo lộ trình cho ${create.names[create.studentIds[0]] ?? 'học sinh'}`
            : create?.step === 'bulk'
              ? `Tạo lộ trình cho ${create.studentIds.length} học sinh`
              : 'Tạo lộ trình'
        }
        onCancel={() => setCreate(null)}
        footer={
          create?.step === 'pick'
            ? [
                <span key="count" className="lp-live-muted lp-picker-count">
                  {create.studentIds.length > 0 ? `Đã chọn ${create.studentIds.length} học sinh` : 'Tick một hoặc nhiều học sinh'}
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
            <p className="lp-live-muted">
              Học sinh lớp <b>{selectedClass?.className}</b>. Mỗi lộ trình dành riêng cho một học sinh, dựa trên điểm các bài đã chấm
              của em đó. Chọn nhiều em để tạo cùng lúc với một lịch học chung.
            </p>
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
