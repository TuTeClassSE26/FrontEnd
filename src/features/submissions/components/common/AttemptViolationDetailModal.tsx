import { useEffect, useState } from 'react'
import { Alert, Button, Modal, Table } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { formatViolationTime, violationLabels } from '../../utils/violationLabels'
import type { ViolationType } from '../../types/antiCheat.types'
import { useTeacherAttemptViolations } from '../../hooks/teacher/useTeacherAntiCheatReport'

export interface ViolationItem {
  id?: string
  number?: number
  type: ViolationType | string
  occurredAt?: string | null
  detail?: string
}
export interface AttemptViolationDetailModalProps {
  open: boolean
  onClose: () => void
  violationCount?: number
  studentName?: string
  examTitle?: string
  submitReason?: string | null
  violations?: ViolationItem[]
  attemptId?: string
  assignmentId?: string
  onCountLoaded?: (count: number) => void
}

const columns = [
  { title: 'Lần', dataIndex: 'number', key: 'number', width: 70 },
  { title: 'Hành vi vi phạm', dataIndex: 'type', key: 'type', render: (type: string) => violationLabels[type as ViolationType] ?? type },
  { title: 'Thời điểm ghi nhận', dataIndex: 'occurredAt', key: 'occurredAt', render: (time: string | null) => time ? formatViolationTime(time) : '—' },
  { title: 'Chi tiết', dataIndex: 'detail', key: 'detail' },
]

function RemoteHistory({
  assignmentId,
  attemptId,
  onCountLoaded,
}: {
  assignmentId: string
  attemptId: string
  onCountLoaded?: (count: number) => void
}) {
  const [page, setPage] = useState(1)
  const query = useTeacherAttemptViolations(assignmentId, attemptId, page)

  useEffect(() => {
    if (query.data?.totalCount != null) {
      onCountLoaded?.(query.data.totalCount)
    }
  }, [query.data?.totalCount, onCountLoaded])

  if (query.isError) return <Alert type="error" showIcon title={getApiErrorMessage(query.error, 'Không thể tải lịch sử vi phạm.')}
    action={<Button onClick={() => void query.refetch()}>Thử lại</Button>} />
  const items: ViolationItem[] = (query.data?.items ?? []).map(v => ({
    id: v.id, number: v.number, type: v.type, occurredAt: v.occurredAt,
    detail: v.events.map(e => violationLabels[e.type] ?? e.type).join(' · '),
  }))
  return <>
    {query.data && <p>Tổng số lần vi phạm: {query.data.totalCount}</p>}
    <Table<ViolationItem> rowKey="id" columns={columns} dataSource={items} loading={query.isFetching}
      pagination={{ current: page, pageSize: query.data?.pageSize ?? 20, total: query.data?.totalCount ?? 0, showSizeChanger: false, onChange: setPage }}
      locale={{ emptyText: 'Chưa có lịch sử vi phạm được ghi nhận.' }} />
  </>
}

export function AttemptViolationDetailModal(props: AttemptViolationDetailModalProps) {
  if (!props.open) return null
  const count = props.violationCount ?? 0

  return <Modal open centered onCancel={props.onClose} footer={null} width={760} title="Chi tiết vi phạm quy chế thi">
    
    
    {props.assignmentId && props.attemptId ? (
      <RemoteHistory
        key={`${props.assignmentId}:${props.attemptId}`}
        assignmentId={props.assignmentId}
        attemptId={props.attemptId}
        onCountLoaded={props.onCountLoaded}
      />
    ) : props.violations?.length ? (
      <Table<ViolationItem> rowKey={(item, index) => item.id ?? String(index)} columns={columns} dataSource={props.violations} />
    ) : (
      <Alert type={count === 0 ? 'success' : 'warning'} showIcon message={`Số lần vi phạm: ${count}`} style={{ marginTop: 16 }} />
    )}
  </Modal>
}
