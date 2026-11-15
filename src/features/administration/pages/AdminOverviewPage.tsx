import {
  BookOutlined, DollarOutlined, RobotOutlined, SolutionOutlined, TeamOutlined, UserOutlined,
} from '@ant-design/icons'
import { Alert, Card, Skeleton } from 'antd'
import type { ReactNode } from 'react'
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { formatCurrency } from '@/shared/utils/formatCurrency'
import '@/features/administration/administration.css'
import { AdminPageHeader } from '../components/adminShared'
import { useAdminOverview } from '../hooks/useAdmin'

function StatCard({ icon, label, value, hint }: { icon: ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="admin-stat">
      <span className="admin-stat__icon">{icon}</span>
      <div>
        <div className="admin-stat__value">{value}</div>
        <div className="admin-stat__label">{label}{hint ? ` · ${hint}` : ''}</div>
      </div>
    </div>
  )
}

const compactVnd = (value: number) => new Intl.NumberFormat('vi-VN', { notation: 'compact' }).format(value)

export default function AdminOverviewPage() {
  const { data, isLoading, error } = useAdminOverview()

  return (
    <main className="admin-page">
      <AdminPageHeader title="Tổng quan hệ thống" description="Số liệu tổng hợp về người dùng, lớp học, doanh thu và AI." />
      {error ? <Alert type="error" showIcon message={getApiErrorMessage(error, 'Không tải được số liệu tổng quan.')} /> : null}
      {isLoading || !data ? (
        !error && <Card><Skeleton active paragraph={{ rows: 8 }} /></Card>
      ) : (
        <>
          <section className="admin-page__stats">
            <StatCard icon={<TeamOutlined />} label="Tổng người dùng" value={String(data.totalUsers)} hint={`${data.activeUsers} đang hoạt động`} />
            <StatCard icon={<SolutionOutlined />} label="Giáo viên" value={String(data.totalTeachers)} />
            <StatCard icon={<UserOutlined />} label="Học sinh" value={String(data.totalStudents)} />
            <StatCard icon={<BookOutlined />} label="Lớp học" value={String(data.totalClasses)} hint={`${data.activeClasses} đang hoạt động`} />
            <StatCard icon={<DollarOutlined />} label="Doanh thu tổng" value={formatCurrency(data.totalRevenueVnd)} />
            <StatCard icon={<DollarOutlined />} label="Doanh thu tháng này" value={formatCurrency(data.monthRevenueVnd)} />
            <StatCard icon={<RobotOutlined />} label="Lượt dùng AI" value={String(data.totalAiRequests)} />
            <StatCard icon={<BookOutlined />} label="Yêu cầu môn học chờ duyệt" value={String(data.pendingSubjectRequests)} />
          </section>
          <section className="admin-page__charts">
            <div className="admin-chart">
              <h2>Doanh thu 6 tháng gần nhất</h2>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={data.revenueChart}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" />
                  <YAxis tickFormatter={compactVnd} width={56} />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Bar dataKey="revenueVnd" name="Doanh thu" fill="#ff5d13" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="admin-chart">
              <h2>Tăng trưởng người dùng</h2>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={data.userGrowthChart}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} width={40} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="teachers" name="Giáo viên" stroke="#073d7b" strokeWidth={2} />
                  <Line type="monotone" dataKey="students" name="Học sinh" stroke="#ff5d13" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </main>
  )
}
