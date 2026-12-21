import { Alert, App, Card, Input, Modal, Select, Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { formatDate } from '@/shared/utils/formatDate'
import '@/features/administration/administration.css'
import { adminApi } from '../api/admin.api'
import { AdminClassOverview, type ClassPeriod } from '../components/AdminClassOverview'
import { AdminPageHeader, AdminSearchInput, StatusTag, statusOptions, toPagination } from '../components/adminShared'
import { useAdminClasses, useAdminMutation } from '../hooks/useAdmin'
import type { AdminClass, AdminClassStatus } from '../types/admin.types'

const CLASS_STATUSES: AdminClassStatus[] = ['Active', 'Completed', 'Cancelled']
const MIN_REASON_LENGTH = 10
const MAX_REASON_LENGTH = 500
// "Hoàn thành" thuộc về giáo viên; quản trị viên chỉ huỷ hoặc mở lại.
const CLASS_STATUS_OPTIONS = statusOptions(CLASS_STATUSES).slice(1)
  .map((o) => (o.value === 'Completed' ? { ...o, disabled: true } : o))
const CLIP = { display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const

export default function AdminClassesPage() {
  const { message, modal } = App.useApp()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [period, setPeriod] = useState<ClassPeriod>({ year: new Date().getFullYear(), month: 0, subject: '' })
  const debouncedSearch = useDebounce(search.trim(), 400)

  const changePeriod = (next: Partial<ClassPeriod>) => {
    setPeriod((prev) => ({ ...prev, ...next }))
    setPage(1)
  }

  const { data, isLoading, isFetching, error } = useAdminClasses({
    page,
    pageSize,
    search: debouncedSearch,
    status,
    year: period.year,
    month: period.month || undefined,
    subject: period.subject,
  })
  const mutation = useAdminMutation((v: { id: string; status: AdminClassStatus; reason?: string }) =>
    adminApi.updateClassStatus(v.id, v.status, v.reason))
  const [cancelTarget, setCancelTarget] = useState<AdminClass | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const reasonTrimmed = cancelReason.trim()
  const reasonValid = reasonTrimmed.length >= MIN_REASON_LENGTH

  const applyStatus = async (record: AdminClass, next: AdminClassStatus, reason?: string) => {
    try {
      await mutation.mutateAsync({ id: record.classId, status: next, reason })
      message.success('Đã cập nhật trạng thái lớp học.')
      return true
    } catch (err) {
      message.error(getApiErrorMessage(err, 'Không thể cập nhật trạng thái lớp học.'))
      return false
    }
  }

  // Cancelling needs a reason the teacher will see; reopening asks for confirmation. Neither happens silently.
  const changeStatus = (record: AdminClass, next: AdminClassStatus) => {
    if (next === record.status) return
    if (next === 'Cancelled') {
      setCancelReason('')
      setCancelTarget(record)
      return
    }
    modal.confirm({
      title: 'Mở lại lớp học?',
      content: `Lớp "${record.className}" sẽ hoạt động trở lại và giáo viên có thể chỉnh sửa lớp.`,
      okText: 'Mở lại',
      cancelText: 'Để nguyên',
      onOk: () => applyStatus(record, next),
    })
  }

  const confirmCancel = async () => {
    if (!cancelTarget || !reasonValid) return
    if (await applyStatus(cancelTarget, 'Cancelled', reasonTrimmed)) setCancelTarget(null)
  }

  const columns: ColumnsType<AdminClass> = [
    {
      title: 'Lớp học',
      key: 'class',
      width: 190,
      render: (_, c) => {
        const detail = [c.subjectName, c.gradeLevel].filter(Boolean).join(' · ')
        return (
          <div title={``}>
            <strong style={CLIP}>{c.className}</strong>
            <div style={{ ...CLIP, color: '#58708e', fontSize: 12 }}>{detail}</div>
          </div>
        )
      },
    },
    {
      title: 'Giáo viên',
      key: 'teacher',
      width: 170,
      render: (_, c) => (
        <div title={` - `}>
          <div style={CLIP}>{c.teacherName}</div>
          <div style={{ ...CLIP, color: '#58708e', fontSize: 12 }}>{c.teacherEmail}</div>
        </div>
      ),
    },
    { title: 'Học sinh', dataIndex: 'studentCount', align: 'right', width: 90 },
    {
      title: 'Học phí',
      key: 'fee',
      align: 'right',
      width: 130,
      render: (_, c) => (
        <div>
          <div>{c.feeAmount.toLocaleString('vi-VN')} ₫</div>
          <div style={{ ...CLIP, color: '#58708e', fontSize: 12 }}>{c.feeType}</div>
        </div>
      ),
    },
    { title: 'Ngày tạo', dataIndex: 'createdAt', width: 110, render: (v: string) => formatDate(v) },
    { title: 'Trạng thái', dataIndex: 'status', width: 110, render: (s: string) => <StatusTag status={s} /> },
    {
      title: 'Đổi trạng thái',
      key: 'change',
      width: 150,
      render: (_, c) => (
        <Select<AdminClassStatus>
          size="small"
          value={c.status}
          options={CLASS_STATUS_OPTIONS as Array<{ value: AdminClassStatus; label: string }>}
          disabled={mutation.isPending}
          onChange={(next) => changeStatus(c, next)}
          style={{ width: 130 }}
        />
      ),
    },
  ]

  return (
    <main className="admin-page">
      <AdminPageHeader title="Quản lý lớp học" description="Theo dõi và điều chỉnh trạng thái các lớp học trong hệ thống." />
      <AdminClassOverview period={period} onChange={changePeriod} />
      <Card className="admin-page__card" styles={{ body: { padding: 0 } }}>
        <div className="admin-page__toolbar">
          <AdminSearchInput value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Tìm theo tên lớp hoặc giáo viên..." />
          <Select value={status} options={statusOptions(CLASS_STATUSES)} onChange={(v) => { setStatus(v); setPage(1) }} style={{ width: 190 }} />
        </div>
        <div className="admin-page__table">
          <Table<AdminClass>
            rowKey="classId"
            columns={columns}
            dataSource={data?.items}
            loading={isLoading || isFetching}
            locale={{ emptyText: error ? getApiErrorMessage(error, 'Không tải được danh sách lớp học.') : 'Chưa có lớp học nào' }}
            pagination={toPagination(data, (p, s) => { setPage(p); setPageSize(s) })}
            tableLayout="fixed"
            scroll={{ x: 950 }}
          />
        </div>
      </Card>
      <Modal
        open={cancelTarget !== null}
        title="Huỷ lớp học"
        okText="Huỷ lớp"
        cancelText="Quay lại"
        okButtonProps={{
          danger: true,
          disabled: !reasonValid,
          // Theme làm nút disabled trông như nút thường, nên làm mờ rõ ràng.
          style: reasonValid ? undefined : { opacity: 0.45, cursor: 'not-allowed' },
        }}
        confirmLoading={mutation.isPending}
        onOk={confirmCancel}
        onCancel={() => setCancelTarget(null)}
        destroyOnClose
      >
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12 }}
          message={`Lớp "${cancelTarget?.className ?? ''}" sẽ không thể chỉnh sửa. Giáo viên và học sinh sẽ thấy lý do bên dưới khi thao tác.`}
        />
        <Input.TextArea
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          rows={4}
          maxLength={MAX_REASON_LENGTH}
          showCount
          placeholder={`Nhập lý do huỷ lớp (tối thiểu ${MIN_REASON_LENGTH} ký tự)`}
        />
        {!reasonValid && (
          <div role="status" style={{ color: '#d4380d', fontSize: 12, marginTop: 4 }}>
            {reasonTrimmed.length === 0
              ? `Vui lòng nhập lý do huỷ lớp (tối thiểu ${MIN_REASON_LENGTH} ký tự) để tiếp tục.`
              : `Cần thêm ${MIN_REASON_LENGTH - reasonTrimmed.length} ký tự nữa.`}
          </div>
        )}
      </Modal>
    </main>
  )
}
