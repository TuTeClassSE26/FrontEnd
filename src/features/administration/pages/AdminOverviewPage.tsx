import { ReloadOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Segmented, Skeleton } from 'antd'
import { useState } from 'react'
import {
  CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { ROUTES } from '@/shared/constants/routes'
import '@/features/administration/administration.css'
import {
  PERIOD_OPTIONS, ResultChart, ResultSummary, totalsFor,
} from '../components/AdminBusinessResult'
import type { ResultPeriod } from '../components/AdminBusinessResult'
import { AdminPlanPerformance } from '../components/AdminPlanPerformance'
import { AdminTaskQueue, Delta, newUsersByMonth } from '../components/AdminOverviewParts'
import type { AdminTask } from '../components/AdminOverviewParts'
import { AdminPageHeader } from '../components/adminShared'
import { useAdminOverview } from '../hooks/useAdmin'

const number = (value: number) => new Intl.NumberFormat('vi-VN').format(value)
const clock = (timestamp: number) =>
  timestamp ? new Date(timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : ''

export default function AdminOverviewPage() {
  const { data, isLoading, error, refetch, isFetching, dataUpdatedAt } = useAdminOverview()
  const [period, setPeriod] = useState<ResultPeriod>('month')

  const controls = (
    <div className="admin-page__refresh">
      <Segmented aria-label="Khoảng thời gian" options={PERIOD_OPTIONS} value={period} onChange={(v) => setPeriod(v as ResultPeriod)} />
      {dataUpdatedAt ? <span>Cập nhật {clock(dataUpdatedAt)}</span> : null}
      <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => void refetch()} aria-label="Làm mới" />
    </div>
  )

  return (
    <main className="admin-page">
      <AdminPageHeader title="Tổng quan" description="Thu, chi và lãi/lỗ của TuteClass." extra={controls} />
      {error ? <Alert type="error" showIcon title={getApiErrorMessage(error, 'Không tải được số liệu tổng quan.')} /> : null}
      {isLoading || !data ? (
        !error && <Card><Skeleton active paragraph={{ rows: 8 }} /></Card>
      ) : (() => {
        const newUsers = newUsersByMonth(data.userGrowthChart)
        const tasks: AdminTask[] = [
          { key: 'subjects', count: data.pendingSubjectRequests, title: 'Yêu cầu môn học chờ duyệt', hint: 'Giáo viên đang chờ phản hồi', to: ROUTES.adminSubjects },
          { key: 'expiring', count: data.plans.expiringSoon, title: 'Gói sắp hết hạn trong 7 ngày', hint: 'Cân nhắc nhắc gia hạn', to: `${ROUTES.adminUsers}?plan=ExpiringSoon` },
          { key: 'credits', count: data.plans.lowCredits, title: 'Giáo viên sắp hết điểm AI', hint: 'Còn dưới 20% điểm của kỳ này', to: `${ROUTES.adminUsers}?plan=LowCredits` },
        ]
        return (
          <>
            <ResultSummary totals={totalsFor(data, period)} period={period} />
            <AdminTaskQueue tasks={tasks} />

            <div className="admin-grid">
              <ResultChart data={data} />
              <section className="admin-card admin-panel" aria-label="Tăng trưởng người dùng">
                <header className="admin-card__head">
                  <div>
                    <h2>Người dùng</h2>
                    <span className="admin-card__sub">
                      {number(data.totalTeachers)} giáo viên · {number(data.totalStudents)} học sinh · {number(data.activeClasses)}/{number(data.totalClasses)} lớp đang hoạt động
                    </span>
                  </div>
                  <div className="admin-card__stat">
                    <b>+{number(newUsers.current)}</b>
                    <Delta current={newUsers.current} previous={newUsers.previous} />
                  </div>
                </header>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={data.userGrowthChart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} />
                    <YAxis allowDecimals={false} width={40} tickLine={false} axisLine={false} />
                    <Tooltip />
                    <Legend iconType="circle" />
                    <Line type="monotone" dataKey="teachers" name="Giáo viên" stroke="#0b2f66" strokeWidth={2} isAnimationActive={false} />
                    <Line type="monotone" dataKey="students" name="Học sinh" stroke="#ff5c00" strokeWidth={2} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </section>
            </div>

            <AdminPlanPerformance plans={data.plans} />
          </>
        )
      })()}
    </main>
  )
}
