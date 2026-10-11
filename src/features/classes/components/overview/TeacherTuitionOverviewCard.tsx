import { Link } from 'react-router-dom'
import { CreditCardOutlined } from '@ant-design/icons'
import { useClassSettingsQuery } from '../../hooks/useClassSettingsQueries'
import { useTuition, money } from '@/features/tuition'
import '@/features/tuition/tuition.css'

export function TeacherTuitionOverviewCard({ classId }: { classId: string }) {
  const settings = useClassSettingsQuery(classId)
  const { query } = useTuition(classId)
  const data = settings.data
  const periods = (query.data ?? []).filter(i => i.status === 'Draft' || i.status === 'Review')
  const progress = periods.length ? Math.max(...periods.map(i => i.units)) : 0
  const total = data?.feeType === 'PerSession' ? data.settings.tuitionCycleSessions ?? 8 : null
  return <article className="teacher-overview-kpi">
    <div className="teacher-overview-kpi-top">
      <span className="teacher-overview-icon teacher-overview-icon--amber"><CreditCardOutlined /></span>
      <Link to={`/classes/${encodeURIComponent(classId)}/settings#tuition-settings`}>Sửa</Link>
    </div>
    <span>{data?.settings.tuitionPerSessionPricing ? 'Học phí mỗi buổi' : 'Học phí'}</span>
    <strong>{settings.isLoading ? 'Đang tải…' : settings.isError ? 'Không thể tải' : money(data?.feeAmount ?? 0)}</strong>
    <span>{query.isLoading ? 'Đang tải số buổi…' : query.isError ? 'Không thể tải số buổi'
      : `${progress}${total ? `/${total}` : ''} buổi${total ? '' : ' · Thu cuối tháng'}`}</span>
  </article>
}
