import { PlusOutlined } from '@ant-design/icons'
import { App, Button, Card, Form, Input, Modal, Popconfirm, Select, Space, Table, Tabs } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { formatDate } from '@/shared/utils/formatDate'
import '@/features/administration/administration.css'
import { adminApi } from '../api/admin.api'
import { AdminPageHeader, AdminSearchInput, StatusTag, statusOptions, toPagination } from '../components/adminShared'
import { useAdminMutation, useAdminSubjectRequests, useAdminSubjects } from '../hooks/useAdmin'
import type { AdminSubject, AdminSubjectRequest, SubjectFormValues } from '../types/admin.types'

function SubjectFormModal({ open, subject, onClose }: { open: boolean; subject: AdminSubject | null; onClose: () => void }) {
  const { message } = App.useApp()
  const [form] = Form.useForm<SubjectFormValues>()
  const mutation = useAdminMutation((values: SubjectFormValues) =>
    subject ? adminApi.updateSubject(subject.subjectId, values) : adminApi.createSubject(values))

  const submit = async (values: SubjectFormValues) => {
    try {
      await mutation.mutateAsync({ ...values, subjectName: values.subjectName.trim(), description: values.description?.trim() || undefined })
      message.success(subject ? 'Đã cập nhật môn học.' : 'Đã thêm môn học.')
      onClose()
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Không thể lưu môn học.'))
    }
  }

  return (
    <Modal
      open={open}
      title={subject ? 'Sửa môn học' : 'Thêm môn học'}
      okText="Lưu"
      cancelText="Huỷ"
      confirmLoading={mutation.isPending}
      onOk={() => form.submit()}
      onCancel={onClose}
      destroyOnHidden
      afterOpenChange={(visible) => {
        if (visible) form.setFieldsValue({ subjectName: subject?.subjectName ?? '', description: subject?.description ?? '', status: subject?.status ?? 'Active' })
      }}
    >
      <Form form={form} layout="vertical" onFinish={submit} initialValues={{ status: 'Active' }}>
        <Form.Item name="subjectName" label="Tên môn học" rules={[{ required: true, whitespace: true, message: 'Hãy nhập tên môn học.' }, { max: 100, message: 'Tối đa 100 ký tự.' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="description" label="Mô tả" rules={[{ max: 500, message: 'Tối đa 500 ký tự.' }]}>
          <Input.TextArea rows={3} />
        </Form.Item>
        <Form.Item name="status" label="Trạng thái">
          <Select options={statusOptions(['Active', 'Inactive']).slice(1)} />
        </Form.Item>
      </Form>
    </Modal>
  )
}

function SubjectsTab() {
  const { message } = App.useApp()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [editing, setEditing] = useState<AdminSubject | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const debouncedSearch = useDebounce(search.trim(), 400)

  const { data, isLoading, isFetching, error } = useAdminSubjects({ page, pageSize, search: debouncedSearch, status })
  const deleteMutation = useAdminMutation((id: string) => adminApi.deleteSubject(id))

  const remove = async (subject: AdminSubject) => {
    try {
      await deleteMutation.mutateAsync(subject.subjectId)
      message.success('Đã xoá môn học.')
    } catch (err) {
      message.error(getApiErrorMessage(err, 'Không thể xoá môn học đang được sử dụng.'))
    }
  }

  const columns: ColumnsType<AdminSubject> = [
    { title: 'Môn học', dataIndex: 'subjectName', render: (v: string, s) => <div><strong>{v}</strong>{s.description ? <div style={{ color: '#58708e', fontSize: 12 }}>{s.description}</div> : null}</div> },
    { title: 'Số lớp', dataIndex: 'classCount', align: 'right' },
    { title: 'Số giáo viên', dataIndex: 'teacherCount', align: 'right' },
    { title: 'Trạng thái', dataIndex: 'status', render: (s: string) => <StatusTag status={s} /> },
    { title: 'Ngày tạo', dataIndex: 'createdAt', render: (v: string) => formatDate(v) },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_, s) => (
        <Space size={4}>
          <Button size="small" type="link" onClick={() => { setEditing(s); setFormOpen(true) }}>Sửa</Button>
          <Popconfirm title="Xoá môn học này?" okText="Xoá" cancelText="Huỷ" okButtonProps={{ danger: true }} onConfirm={() => remove(s)}>
            <Button size="small" type="link" danger>Xoá</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <>
      <div className="admin-page__toolbar">
        <AdminSearchInput value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Tìm theo tên môn học..." />
        <Select value={status} options={statusOptions(['Active', 'Inactive'])} onChange={(v) => { setStatus(v); setPage(1) }} style={{ width: 190 }} />
        <Button type="primary" icon={<PlusOutlined />} style={{ marginLeft: 'auto' }} onClick={() => { setEditing(null); setFormOpen(true) }}>Thêm môn học</Button>
      </div>
      <div className="admin-page__table">
        <Table<AdminSubject>
          rowKey="subjectId"
          columns={columns}
          dataSource={data?.items}
          loading={isLoading || isFetching}
          locale={{ emptyText: error ? getApiErrorMessage(error, 'Không tải được danh sách môn học.') : 'Chưa có môn học nào' }}
          pagination={toPagination(data, (p, s) => { setPage(p); setPageSize(s) })}
          scroll={{ x: 'max-content' }}
        />
      </div>
      <SubjectFormModal open={formOpen} subject={editing} onClose={() => setFormOpen(false)} />
    </>
  )
}

function RequestsTab() {
  const { message } = App.useApp()
  const [status, setStatus] = useState('Pending')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [rejecting, setRejecting] = useState<AdminSubjectRequest | null>(null)
  const [note, setNote] = useState('')

  const { data, isLoading, isFetching, error } = useAdminSubjectRequests({ page, pageSize, status })
  const approve = useAdminMutation((id: string) => adminApi.approveSubjectRequest(id))
  const reject = useAdminMutation((v: { id: string; note?: string }) => adminApi.rejectSubjectRequest(v.id, v.note))

  const doApprove = async (r: AdminSubjectRequest) => {
    try {
      await approve.mutateAsync(r.subjectRequestId)
      message.success('Đã duyệt yêu cầu và tạo môn học.')
    } catch (err) {
      message.error(getApiErrorMessage(err, 'Không thể duyệt yêu cầu.'))
    }
  }

  const doReject = async () => {
    if (!rejecting) return
    try {
      await reject.mutateAsync({ id: rejecting.subjectRequestId, note: note.trim() || undefined })
      message.success('Đã từ chối yêu cầu.')
      setRejecting(null)
      setNote('')
    } catch (err) {
      message.error(getApiErrorMessage(err, 'Không thể từ chối yêu cầu.'))
    }
  }

  const columns: ColumnsType<AdminSubjectRequest> = [
    { title: 'Môn học đề xuất', dataIndex: 'subjectName', render: (v: string, r) => <div><strong>{v}</strong>{r.description ? <div style={{ color: '#58708e', fontSize: 12 }}>{r.description}</div> : null}</div> },
    { title: 'Giáo viên', key: 'teacher', render: (_, r) => <div><div>{r.teacherName}</div><div style={{ color: '#58708e', fontSize: 12 }}>{r.teacherEmail}</div></div> },
    { title: 'Ngày gửi', dataIndex: 'createdAt', render: (v: string) => formatDate(v, 'DD/MM/YYYY HH:mm') },
    { title: 'Trạng thái', dataIndex: 'status', render: (s: string) => <StatusTag status={s} /> },
    { title: 'Ghi chú duyệt', dataIndex: 'reviewNote', render: (v: string | null) => v || '—' },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_, r) =>
        r.status === 'Pending' ? (
          <Space size={4}>
            <Popconfirm title="Duyệt yêu cầu và tạo môn học?" okText="Duyệt" cancelText="Huỷ" onConfirm={() => doApprove(r)}>
              <Button size="small" type="link" loading={approve.isPending}>Duyệt</Button>
            </Popconfirm>
            <Button size="small" type="link" danger onClick={() => setRejecting(r)}>Từ chối</Button>
          </Space>
        ) : '—',
    },
  ]

  return (
    <>
      <div className="admin-page__toolbar">
        <Select value={status} options={statusOptions(['Pending', 'Approved', 'Rejected'])} onChange={(v) => { setStatus(v); setPage(1) }} style={{ width: 190 }} />
      </div>
      <div className="admin-page__table">
        <Table<AdminSubjectRequest>
          rowKey="subjectRequestId"
          columns={columns}
          dataSource={data?.items}
          loading={isLoading || isFetching}
          locale={{ emptyText: error ? getApiErrorMessage(error, 'Không tải được danh sách yêu cầu.') : 'Không có yêu cầu nào' }}
          pagination={toPagination(data, (p, s) => { setPage(p); setPageSize(s) })}
          scroll={{ x: 'max-content' }}
        />
      </div>
      <Modal
        open={!!rejecting}
        title={`Từ chối môn "${rejecting?.subjectName ?? ''}"`}
        okText="Từ chối"
        cancelText="Huỷ"
        okButtonProps={{ danger: true }}
        confirmLoading={reject.isPending}
        onOk={doReject}
        onCancel={() => { setRejecting(null); setNote('') }}
        destroyOnHidden
      >
        <Input.TextArea rows={3} maxLength={500} showCount value={note} onChange={(e) => setNote(e.target.value)} placeholder="Lý do từ chối (không bắt buộc)" />
      </Modal>
    </>
  )
}

export default function AdminSubjectsPage() {
  return (
    <main className="admin-page">
      <AdminPageHeader title="Quản lý môn học" description="Quản lý danh mục môn học và duyệt yêu cầu tạo môn từ giáo viên." />
      <Card className="admin-page__card" styles={{ body: { padding: 0 } }}>
        <Tabs
          style={{ padding: '0 20px' }}
          items={[
            { key: 'subjects', label: 'Danh mục môn học', children: <SubjectsTab /> },
            { key: 'requests', label: 'Yêu cầu từ giáo viên', children: <RequestsTab /> },
          ]}
        />
      </Card>
    </main>
  )
}
