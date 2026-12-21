import { useMemo, useState } from 'react'
import { Alert, Avatar, Button, Input, Modal, Popover, Progress, Table, Tag, Tooltip } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { FolderOpenOutlined, SearchOutlined } from '@ant-design/icons'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { resolveAvatarUrl } from '@/shared/utils/avatar'
import { useClassStudentOptions } from '@/features/classes'
import { useClassSuggestions } from '../../hooks/useLearningPathQueries'
import type { LearningPathSuggestion, LearningPathTracking } from '../../types/learningPathApi.types'
import { isAdvancedCandidate, openPathsOf, strongLessonIds, weakLessonIds } from '../../utils/bulkLearningPath'
import { formatPercent, scoreLevel, strategyColor, timeAgo } from '../../utils/learningPathPresentation'
import { PathStatusPills } from './PathStatusPills'
import { TemplateLibraryModal } from './TeacherLearningPathTemplates'

interface Props {
  classId: string
  /** Every path of the teacher, to show who already has one. */
  paths: LearningPathTracking[]
  selected: string[]
  onChange: (studentIds: string[], names: Record<string, string>, intent?: PickIntent) => void
}

/** What the quick pick was for: the next step opens on the matching lesson mode. */
export type PickIntent = 'IMPROVE' | 'ADVANCE'

interface Row {
  studentId: string
  fullName: string
  avatarUrl: string | null
  suggestion: LearningPathSuggestion | undefined
  loading: boolean
  error: unknown
  weakCount: number
  strongCount: number
  open: LearningPathTracking[]
}

/** Clicks inside popups must not toggle the table row behind them (React events bubble through portals). */
const stop = (event: { stopPropagation: () => void }) => event.stopPropagation()

const openPathColumns: ColumnsType<LearningPathTracking> = [
  {
    title: 'Lộ trình',
    key: 'path',
    render: (_, row) => <b className="lp-mgr-path-title" title={row.summary.title}>{row.summary.title}</b>,
  },
  {
    title: 'Tiến độ',
    key: 'progress',
    width: 200,
    render: (_, row) => <Progress percent={Math.round(row.summary.progressPercent)} size="small" />,
  },
  { title: 'Trạng thái', key: 'status', width: 190, render: (_, row) => <PathStatusPills row={row} /> },
  {
    title: 'Học gần nhất',
    key: 'last',
    width: 120,
    render: (_, row) => <span className="lp-live-muted">{row.summary.status === 'DRAFT' ? '—' : timeAgo(row.lastActivityAt)}</span>,
  },
]

/** "Lộ trình hiện có" cell: the number of open paths; clicking it lists them like the main table (without the student). */
function OpenPathsCell({ name, paths }: { name: string; paths: LearningPathTracking[] }) {
  const [open, setOpen] = useState(false)
  return (
    // Clicks (also those coming through the portal) must not toggle the student row behind.
    <span onClick={stop} onKeyDown={stop}>
      <button
        type="button"
        className="lp-picker-num"
        aria-label={`${paths.length} lộ trình hiện có, bấm để xem danh sách`}
        onClick={() => setOpen(true)}
      >
        {paths.length}
      </button>
      <Modal
        open={open}
        width={860}
        style={{ top: 40 }}
        footer={null}
        destroyOnClose
        title={`Lộ trình hiện có của ${name}`}
        rootClassName="lp-mgr lp-open-paths"
        onCancel={() => setOpen(false)}
      >
        <Table<LearningPathTracking>
          rowKey={(row) => row.summary.learningPathId}
          columns={openPathColumns}
          dataSource={paths}
          pagination={false}
          tableLayout="fixed"
          // A long list scrolls inside the dialog (header stays) instead of pushing it past the bottom of the window.
          scroll={{ y: 'max(200px, min(520px, calc(100vh - 260px)))' }}
        />
      </Modal>
    </span>
  )
}

/**
 * Step 1 of "Tạo lộ trình": the students of the class with what the teacher needs to choose them — level, lessons to
 * improve, and the path they already have. Several can be ticked; one opens the detailed single-student form.
 */
export function TeacherLearningPathStudentPicker({ classId, paths, selected, onChange }: Props) {
  const students = useClassStudentOptions(classId)
  const list = useMemo(() => students.data ?? [], [students.data])
  const suggestions = useClassSuggestions(classId, list.map((s) => s.studentId))
  const [search, setSearch] = useState('')
  const [libraryOpen, setLibraryOpen] = useState(false)

  const rows: Row[] = list.map((s, i) => {
    const q = suggestions[i]
    return {
      studentId: s.studentId,
      fullName: s.fullName,
      avatarUrl: s.avatarUrl ?? null,
      suggestion: q?.data,
      loading: Boolean(q?.isLoading),
      error: q?.error,
      weakCount: weakLessonIds(q?.data).length,
      strongCount: strongLessonIds(q?.data).length,
      open: openPathsOf(paths, classId, s.studentId),
    }
  })
  const needle = search.trim().toLocaleLowerCase('vi')
  const visible = needle ? rows.filter((r) => r.fullName.toLocaleLowerCase('vi').includes(needle)) : rows
  const names = Object.fromEntries(rows.map((r) => [r.studentId, r.fullName]))
  const set = (ids: string[], intent?: PickIntent) => onChange(ids, names, intent)
  const needing = rows.filter((r) => r.weakCount > 0 && r.open.length === 0).map((r) => r.studentId)
  const advanced = rows.filter((r) => isAdvancedCandidate(r.suggestion) && r.open.length === 0).map((r) => r.studentId)

  const columns: ColumnsType<Row> = [
    {
      title: 'Học sinh',
      key: 'name',
      sorter: (a, b) => a.fullName.localeCompare(b.fullName, 'vi'),
      render: (_, r) => (
        <span className="lp-mgr-student">
          <Avatar size={28} src={resolveAvatarUrl(r.avatarUrl) ?? undefined}>
            {r.fullName.trim().split(/\s+/).at(-1)?.[0]?.toUpperCase()}
          </Avatar>
          <b>{r.fullName}</b>
        </span>
      ),
    },
    {
      title: 'Học lực',
      key: 'tier',
      width: 190,
      sorter: (a, b) => (a.suggestion?.averageScoreOn10 ?? -1) - (b.suggestion?.averageScoreOn10 ?? -1),
      render: (_, r) =>
        r.loading ? (
          <span className="lp-live-muted">Đang tải…</span>
        ) : r.error ? (
          <Tooltip title={getApiErrorMessage(r.error, 'Không tải được dữ liệu.')}>
            <Tag color="error">Lỗi dữ liệu</Tag>
          </Tooltip>
        ) : r.suggestion ? (
          r.suggestion.averageScoreOn10 !== null ? (
            <span className="lp-picker-score">
              <b>{r.suggestion.averageScoreOn10.toFixed(1)}</b>
              <span className={`lp-picker-level lp-picker-level--${scoreLevel(r.suggestion.averageScoreOn10).modifier}`}>
                {scoreLevel(r.suggestion.averageScoreOn10).label}
              </span>
            </span>
          ) : (
            <Tag>Chưa đủ dữ liệu</Tag>
          )
        ) : null,
    },
    {
      title: 'Bài cần cải thiện',
      key: 'weak',
      sorter: (a, b) => a.weakCount - b.weakCount,
      render: (_, r) => {
        const weak = (r.suggestion?.lessons ?? []).filter((l) => l.strategy === 'REMEDIATE' || l.strategy === 'CONSOLIDATE')
        if (r.loading) return null
        if (weak.length === 0)
          return r.strongCount > 0 ? (
            <span className="lp-live-tags">
              <Tag color={strategyColor.EXTEND}>Vững {r.strongCount} bài · có thể nâng cao</Tag>
            </span>
          ) : (
            <span className="lp-live-muted">—</span>
          )
        return (
          <span className="lp-live-tags lp-picker-weak">
            {weak.slice(0, 2).map((l) => (
              <Tag key={l.lessonNodeId} color={strategyColor[l.strategy]} title={l.reason}>
                {l.name} · {formatPercent(l.percent)}
              </Tag>
            ))}
            {weak.length > 2 && (
              <Popover
                trigger="click"
                placement="bottomLeft"
                title={`Bài cần cải thiện của ${r.fullName} (${weak.length})`}
                content={
                  <div className="lp-picker-pop" onClick={stop}>
                    {weak.map((l) => (
                      <div key={l.lessonNodeId} className="lp-picker-pop-row" title={l.reason}>
                        <span>{l.name}</span>
                        <Tag color={strategyColor[l.strategy]}>{formatPercent(l.percent)}</Tag>
                      </div>
                    ))}
                  </div>
                }
              >
                <button type="button" className="lp-picker-more" onClick={stop}>+{weak.length - 2} bài</button>
              </Popover>
            )}
          </span>
        )
      },
    },
    {
      title: 'Lộ trình hiện có',
      key: 'open',
      width: 150,
      render: (_, r) =>
        r.open.length === 0 ? (
          <span className="lp-live-muted">—</span>
        ) : (
          <OpenPathsCell name={r.fullName} paths={r.open} />
        ),
    },
  ]

  if (students.isError)
    return <Alert type="error" showIcon message={getApiErrorMessage(students.error, 'Không tải được học sinh.')} />

  return (
    <div className="lp-picker">
      <div className="lp-picker-tools">
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Tìm học sinh"
          aria-label="Tìm học sinh"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="lp-picker-search"
        />
        <Tooltip title="Các em có bài cần cải thiện và chưa có lộ trình">
          <Button disabled={needing.length === 0} onClick={() => set(needing, 'IMPROVE')}>
            Chọn các em cần cải thiện{needing.length > 0 ? ` (${needing.length})` : ''}
          </Button>
        </Tooltip>
        <Tooltip title="Các em giỏi, hoặc đã vững các bài (không còn bài cần cải thiện), chưa có lộ trình">
          <Button disabled={advanced.length === 0} onClick={() => set(advanced, 'ADVANCE')}>
            Chọn các em khá giỏi{advanced.length > 0 ? ` (${advanced.length})` : ''}
          </Button>
        </Tooltip>
        {selected.length > 0 && <Button onClick={() => set([])}>Bỏ chọn</Button>}
        <Button className="lp-picker-library" icon={<FolderOpenOutlined />} onClick={() => setLibraryOpen(true)}>
          Kho lộ trình
        </Button>
      </div>
      <TemplateLibraryModal open={libraryOpen} classId={classId} onClose={() => setLibraryOpen(false)} />
      <Table<Row>
        size="small"
        rowKey="studentId"
        loading={students.isLoading}
        columns={columns}
        dataSource={visible}
        pagination={false}
        // Sized from the window so the dialog footer ("Tiếp tục") always stays on screen.
        scroll={{ y: 'max(240px, calc(100vh - 360px))' }}
        rowSelection={{
          selectedRowKeys: selected,
          onChange: (keys) => {
            // Keep the ticks of students hidden by the search.
            const hidden = selected.filter((id) => !visible.some((r) => r.studentId === id))
            set([...hidden, ...keys.map(String)])
          },
        }}
        onRow={(r) => ({
          onClick: () => set(selected.includes(r.studentId) ? selected.filter((id) => id !== r.studentId) : [...selected, r.studentId]),
        })}
        locale={{ emptyText: students.isLoading ? 'Đang tải…' : 'Lớp chưa có học sinh' }}
      />
    </div>
  )
}
