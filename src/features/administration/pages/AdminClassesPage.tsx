import { App, Card, Select, Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { formatCurrency } from '@/shared/utils/formatCurrency'
import { formatDate } from '@/shared/utils/formatDate'
import '@/features/administration/administration.css'
import { adminApi } from '../api/admin.api'
import { AdminPageHeader, AdminSearchInput, StatusTag, statusOptions, toPagination } from '../components/adminShared'
import { useAdminClasses, useAdminMutation } from '../hooks/useAdmin'
import type { AdminClass, AdminClassStatus } from '../types/admin.types'

const CLASS_STATUSES: AdminClassStatus[] = ['Draft', 'Active', 'Completed', 'Archived']
const CLASS_STATUS_OPTIONS = statusOptions(CLASS_STATUSES).slice(1)

export default function AdminClassesPage() {
  const { message } = App.useApp()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const debouncedSearch = useDebounce(search.trim(), 400)

  const { data, isLoading, isFetching, error } = useAdminClasses({ page, pageSize, search: debouncedSearch, status })
  const mutation = useAdminMutation((v: { id: string; status: AdminClassStatus }) => adminApi.updateClassStatus(v.id, v.status))

  const changeStatus = async (record: AdminClass, next: AdminClassStatus) => {
    try {
      await mutation.mutateAsync({ id: record.classId, status: next })
      message.success('Đã cập nhật trạng thái lớp học.')
    } catch (err) {
      message.error(getApiErrorMessage(err, 'Không thể cập nhật trạng thái lớp học.'))
    }
  }

  const columns: ColumnsType<AdminClass> = [
    {
      title: 'Lớp học',
      key: 'class',
      render: (_, c) => (
        <div>
          <strong>{c.className}</strong>
          <div style={{ color: '#58708e', fontSize: 12 }}>{[c.subjectName, c.gradeLevel].filter(Boolean).join(' · ')}</div>
        </div>
      ),
    },
    {
      title: 'Giáo viên',
      key: 'teacher',
      render: (_, c) => (
        <div>
          <div>{c.teacherName}</div>
          <div style={{ color: '#58708e', fontSize: 12 }}>{c.teacherEmail}</div>
        </div>
      ),
    },
    { title: 'Học sinh', dataIndex: 'studentCount', align: 'right' },
    { title: 'Học phí', dataIndex: 'feeAmount', align: 'right', render: (v: number) => formatCurrency(v) },
    { title: 'Ngày tạo', dataIndex: 'createdAt', render: (v: string) => formatDate(v) },
    { title: 'Trạng thái', dataIndex: 'status', render: (s: string) => <StatusTag status={s} /> },
    {
      title: 'Đổi trạng thái',
      key: 'change',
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
            scroll={{ x: 'max-content' }}
          />
        </div>
      </Card>
    </main>
  )
}
