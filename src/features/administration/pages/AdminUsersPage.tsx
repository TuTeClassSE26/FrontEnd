import { PlusOutlined } from '@ant-design/icons'
import { App, Avatar, Button, Card, Drawer, Form, Input, Modal, Popconfirm, Select, Skeleton, Space, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useProfileDetails } from '@/features/profile'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { formatDate } from '@/shared/utils/formatDate'
import { normalizeEmail, normalizeFullName, validateEmail, validateFullName } from '@/features/auth/utils/authValidation'
import { validatePassword } from '@/shared/utils/passwordValidation'
import '@/features/administration/administration.css'
import { adminApi } from '../api/admin.api'
import { TeacherAiCreditsSection } from '../components/AdminAiCredits'
import {
  AdminPageHeader, AdminSearchInput, ROLE_LABELS, StatusTag, statusOptions, toPagination,
} from '../components/adminShared'
import { CreditCell, PLAN_FILTER_OPTIONS, PlanExpiry, PlanTag } from '../components/AdminPlanColumns'
import { useAdminMutation, useAdminUserDetail, useAdminUsers } from '../hooks/useAdmin'
import type { AdminCreateUserValues, AdminUser } from '../types/admin.types'

const ROLE_OPTIONS = [
  { value: 'all', label: 'Tất cả vai trò' },
  { value: 'Teacher', label: ROLE_LABELS.Teacher },
  { value: 'Student', label: ROLE_LABELS.Student },
]

const dateTime = (value: string | null) => (value ? formatDate(value, 'DD/MM/YYYY HH:mm') : '—')

function UserDetailDrawer({ userId, onClose }: { userId: string | null; onClose: () => void }) {
  const { message } = App.useApp()
  const { data, isLoading } = useAdminUserDetail(userId)
  const myId = useProfileDetails().data?.userId
  const statusMutation = useAdminMutation((v: { id: string; status: 'Active' | 'Banned' }) => adminApi.updateUserStatus(v.id, v.status))
  const resetMutation = useAdminMutation((id: string) => adminApi.sendPasswordReset(id))

  const rows: Array<[string, string | number | null | undefined]> = data
    ? [
        ['Email', data.email],
        ['Số điện thoại', data.phone],
        ['Vai trò', ROLE_LABELS[data.roleName] ?? data.roleName],
        ['Xác thực email', data.emailVerified ? 'Đã xác thực' : 'Chưa xác thực'],
        ['Ngày tạo', dateTime(data.createdAt)],
        ['Đăng nhập gần nhất', dateTime(data.lastLoginAt)],
        ...(data.roleName === 'Teacher'
          ? ([
              ['Số lớp đã dạy', data.totalClassesTaught],
              ['Ngân hàng', data.bankName],
              ['Số tài khoản', data.bankAccountNumber],
              ['Chủ tài khoản', data.bankAccountHolderName],
            ] as Array<[string, string | number | null | undefined]>)
          : []),
        ...(data.roleName === 'Student'
          ? ([
              ['Trường', data.schoolName],
              ['Phụ huynh', data.parentName],
              ['SĐT phụ huynh', data.parentPhone],
              ['Số lớp tham gia', data.totalClassesEnrolled],
            ] as Array<[string, string | number | null | undefined]>)
          : []),
      ]
    : []

  const banned = data?.status === 'Banned'
  const canLock = !!data && data.roleName !== 'Admin' && data.userId !== myId

  const toggleStatus = async () => {
    if (!data) return
    const next = banned ? 'Active' : 'Banned'
    try {
      await statusMutation.mutateAsync({ id: data.userId, status: next })
      message.success(next === 'Banned' ? 'Đã khoá tài khoản.' : 'Đã mở khoá tài khoản.')
    } catch (err) {
      message.error(getApiErrorMessage(err, 'Không thể cập nhật trạng thái tài khoản.'))
    }
  }

  const sendReset = async () => {
    if (!data) return
    try {
      const result = await resetMutation.mutateAsync(data.userId)
      message.success(`Đã gửi mã đặt lại mật khẩu tới ${data.email} (hiệu lực ${result.expiresInMinutes} phút).`)
    } catch (err) {
      message.error(getApiErrorMessage(err, 'Không thể gửi mã đặt lại mật khẩu.'))
    }
  }

  return (
    <Drawer
      open={!!userId}
      onClose={onClose}
      width={440}
      title="Thông tin người dùng"
      destroyOnHidden
      footer={data ? (
        <Space wrap>
          <Popconfirm
            title="Gửi mã đặt lại mật khẩu?"
            description={`Mã sẽ được gửi tới ${data.email}. Người dùng tự đặt mật khẩu mới, admin không biết mật khẩu.`}
            okText="Gửi mã"
            cancelText="Huỷ"
            okButtonProps={{ loading: resetMutation.isPending }}
            onConfirm={sendReset}
          >
            <Button>Gửi mã đặt lại mật khẩu</Button>
          </Popconfirm>
          {canLock ? (
            <Popconfirm
              title={banned ? 'Mở khoá tài khoản này?' : 'Khoá tài khoản này?'}
              description={banned ? 'Người dùng đăng nhập lại được, dữ liệu giữ nguyên.' : 'Người dùng bị đăng xuất ngay và không đăng nhập được. Dữ liệu được giữ nguyên.'}
              okText="Xác nhận"
              cancelText="Huỷ"
              okButtonProps={{ loading: statusMutation.isPending }}
              onConfirm={toggleStatus}
            >
              <Button danger={!banned}>{banned ? 'Mở khoá tài khoản' : 'Khoá tài khoản'}</Button>
            </Popconfirm>
          ) : null}
        </Space>
      ) : null}
    >
      {isLoading || !data ? (
        <Skeleton active avatar paragraph={{ rows: 6 }} />
      ) : (
        <>
          <Space align="center" size={14} style={{ marginBottom: 20 }}>
            <Avatar size={56} src={data.avatarUrl ?? undefined}>{data.fullName.charAt(0)}</Avatar>
            <div>
              <strong>{data.fullName}</strong>
              <div><StatusTag status={data.status} /></div>
            </div>
          </Space>
          <dl className="admin-detail">
            {rows.map(([label, value]) => (
              <div key={label} style={{ display: 'contents' }}>
                <dt>{label}</dt>
                <dd>{value === null || value === undefined || value === '' ? '—' : value}</dd>
              </div>
            ))}
          </dl>
          {data.roleName === 'Teacher' ? (
            <section style={{ marginTop: 24 }}>
              <h3 style={{ margin: '0 0 10px', fontSize: 15 }}>Điểm AI</h3>
              <TeacherAiCreditsSection userId={data.userId} />
            </section>
          ) : null}
        </>
      )}
    </Drawer>
  )
}

const toRule = (validate: (value?: string) => string | undefined) => ({
  validator: (_: unknown, value?: string) => {
    const error = validate(value)
    return error ? Promise.reject(new Error(error)) : Promise.resolve()
  },
})

function CreateUserModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { message } = App.useApp()
  const [form] = Form.useForm<AdminCreateUserValues>()
  const mutation = useAdminMutation((v: AdminCreateUserValues) => adminApi.createUser(v))

  const close = () => { form.resetFields(); onClose() }

  const submit = async (values: AdminCreateUserValues) => {
    try {
      await mutation.mutateAsync({
        ...values,
        fullName: normalizeFullName(values.fullName),
        email: normalizeEmail(values.email),
        phone: values.phone?.trim() || undefined,
      })
      message.success('Đã tạo tài khoản.')
      close()
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Không thể tạo tài khoản.'))
    }
  }

  return (
    <Modal
      open={open}
      title="Tạo tài khoản"
      okText="Tạo tài khoản"
      cancelText="Huỷ"
      confirmLoading={mutation.isPending}
      onOk={() => form.submit()}
      onCancel={close}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" onFinish={submit} initialValues={{ role: 'Teacher' }}>
        <Form.Item name="role" label="Vai trò" rules={[{ required: true }]}>
          <Select options={[
            { value: 'Teacher', label: ROLE_LABELS.Teacher },
            { value: 'Student', label: ROLE_LABELS.Student },
          ]} />
        </Form.Item>
        <Form.Item name="fullName" label="Họ tên" rules={[toRule(validateFullName)]}>
          <Input maxLength={100} autoComplete="off" />
        </Form.Item>
        <Form.Item name="email" label="Email" rules={[toRule(validateEmail)]}>
          <Input type="email" maxLength={255} autoComplete="off" />
        </Form.Item>
        <Form.Item name="phone" label="Số điện thoại (không bắt buộc)" rules={[{ max: 20, message: 'Tối đa 20 ký tự.' }]}>
          <Input maxLength={20} autoComplete="off" />
        </Form.Item>
        <Form.Item
          name="password"
          label="Mật khẩu"
          extra="Tài khoản được kích hoạt ngay, không cần xác minh email. Hãy gửi mật khẩu cho người dùng."
          rules={[toRule(validatePassword)]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      </Form>
    </Modal>
  )
}

export default function AdminUsersPage() {
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('all')
  const [status, setStatus] = useState('all')
  const [searchParams] = useSearchParams()
  const [plan, setPlan] = useState(() => {
    const requested = searchParams.get('plan')
    return PLAN_FILTER_OPTIONS.some((option) => option.value === requested) ? (requested as string) : 'all'
  })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const debouncedSearch = useDebounce(search.trim(), 400)

  const { data, isLoading, isFetching, error } = useAdminUsers({ page, pageSize, search: debouncedSearch, role, status, plan })

  const reset = (apply: () => void) => { apply(); setPage(1) }

  const columns: ColumnsType<AdminUser> = [
    {
      title: 'Người dùng',
      key: 'user',
      render: (_, u) => (
        <Space>
          <Avatar src={u.avatarUrl ?? undefined}>{u.fullName.charAt(0)}</Avatar>
          <div>
            <div><strong>{u.fullName}</strong></div>
            <div style={{ color: '#58708e', fontSize: 12 }}>{u.email}</div>
          </div>
        </Space>
      ),
    },
    { title: 'Vai trò', dataIndex: 'roleName', render: (r: string) => <Tag>{ROLE_LABELS[r] ?? r}</Tag> },
    { title: 'Trạng thái', dataIndex: 'status', render: (s: string) => <StatusTag status={s} /> },
    { title: 'Gói', dataIndex: 'planCode', render: (code: string | null | undefined) => <PlanTag planCode={code} /> },
    { title: 'Hết hạn', key: 'planEndsAt', render: (_, u) => <PlanExpiry user={u} /> },
    { title: 'Điểm AI còn lại', key: 'credits', render: (_, u) => <CreditCell user={u} /> },
    { title: 'Ngày tạo', dataIndex: 'createdAt', render: (v: string) => formatDate(v) },
    { title: 'Đăng nhập gần nhất', dataIndex: 'lastLoginAt', render: dateTime },
  ]

  return (
    <main className="admin-page">
      <AdminPageHeader title="Quản lý người dùng" description="Xem và quản lý tài khoản giáo viên, học sinh trong hệ thống." />
      <Card className="admin-page__card" styles={{ body: { padding: 0 } }}>
        <div className="admin-page__toolbar">
          <AdminSearchInput value={search} onChange={(v) => reset(() => setSearch(v))} placeholder="Tìm theo tên hoặc email..." />
          <Select value={role} options={ROLE_OPTIONS} onChange={(v) => reset(() => setRole(v))} style={{ width: 170 }} />
          <Select value={status} options={statusOptions(['Active', 'Inactive', 'Banned'])} onChange={(v) => reset(() => setStatus(v))} style={{ width: 190 }} />
          <Select value={plan} options={PLAN_FILTER_OPTIONS} onChange={(v) => reset(() => setPlan(v))} style={{ width: 230 }} aria-label="Lọc theo gói" />
          <Button type="primary" icon={<PlusOutlined />} style={{ marginLeft: 'auto' }} onClick={() => setCreateOpen(true)}>Tạo tài khoản</Button>
        </div>
        <div className="admin-page__table">
          <Table<AdminUser>
            rowKey="userId"
            columns={columns}
            dataSource={data?.items}
            loading={isLoading || isFetching}
            locale={{ emptyText: error ? getApiErrorMessage(error, 'Không tải được danh sách người dùng.') : 'Chưa có dữ liệu người dùng' }}
            pagination={toPagination(data, (p, s) => { setPage(p); setPageSize(s) })}
            scroll={{ x: 'max-content' }}
            rowClassName="admin-row-clickable"
            onRow={(u) => ({
              onClick: () => setDetailId(u.userId),
              onKeyDown: (event) => { if (event.key === 'Enter') setDetailId(u.userId) },
              tabIndex: 0,
              'aria-label': `Xem thông tin ${u.fullName}`,
            })}
          />
        </div>
      </Card>
      <UserDetailDrawer userId={detailId} onClose={() => setDetailId(null)} />
      <CreateUserModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </main>
  )
}
