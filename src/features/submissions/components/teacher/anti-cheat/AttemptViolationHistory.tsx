import { Alert, Table } from 'antd'
import type { AntiCheatPage, TeacherViolation } from '../../../types/teacherAntiCheat.types'
import { formatViolationTime, violationLabels } from '../../../utils/violationLabels'
interface Props { data?: AntiCheatPage<TeacherViolation>; loading: boolean; error: string | null; page: number; onPage: (page: number) => void }
export function AttemptViolationHistory({ data, loading, error, page, onPage }: Props) {
  if (error) return <Alert type="error" title={error} showIcon />
  return <Table<TeacherViolation> rowKey="id" dataSource={data?.items ?? []} loading={loading}
    locale={{ emptyText: 'Chưa ghi nhận vi phạm.' }}
    pagination={{ current: page, pageSize: 20, total: data?.totalCount ?? 0, onChange: onPage, showSizeChanger: false } as any}
    columns={[
      { title: 'Lần', dataIndex: 'number' },
      { title: 'Loại vi phạm', dataIndex: 'type', render: (value: TeacherViolation['type']) => violationLabels[value] ?? value },
      { title: 'Thời điểm ghi nhận', dataIndex: 'occurredAt', render: formatViolationTime },
    ]}
    expandable={{ expandedRowRender: row => <ul>{row.events.map(event => <li key={event.id}>
      {violationLabels[event.type] ?? event.type} — {formatViolationTime(event.occurredAt)}
    </li>)}</ul> }} />
}
