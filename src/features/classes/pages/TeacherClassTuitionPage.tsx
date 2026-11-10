import { Button, Spin, Alert } from 'antd'
import { DollarOutlined, PieChartOutlined, SettingOutlined, TeamOutlined } from '@ant-design/icons'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTeacherClasses } from '@/features/classes/hooks/useTeacherClasses'
import { useTeacherClassFilter } from '@/features/classes/hooks/useTeacherClassFilter'
import { useTeacherOverview } from '@/features/classes/hooks/useTeacherOverview'
import { TeacherClassSelector } from '@/features/classes/components/overview/TeacherClassSelector'
import { TeacherOverviewScreen } from '@/features/classes/components/overview/TeacherOverviewScreen'
import { formatOverviewGradeLevel } from '@/features/classes/utils/teacherOverviewPresentation'
import { useClassSettingsQuery } from '@/features/classes/hooks/useClassSettingsQueries'
import { TeacherTuitionPanel } from '@/features/tuition'
import './teacher-dashboard.css'
import '@/features/tuition/tuition.css'

type DashboardSection = 'overview' | 'tuition'

function readSection(params: URLSearchParams): DashboardSection {
  return params.get('section') === 'tuition' ? 'tuition' : 'overview'
}

export default function TeacherClassTuitionPage() {
  const [params, setParams] = useSearchParams()
  const section = readSection(params)
  const overview = useTeacherOverview()

  function selectSection(next: DashboardSection) {
    setParams((current) => {
      const search = new URLSearchParams(current)
      search.set('section', next)
      return search
    }, { replace: true })
  }

  return (
    <main className="teacher-dashboard">
      <aside aria-label="Mục dashboard">
        <button type="button" className={section === 'overview' ? 'is-active' : undefined} onClick={() => selectSection('overview')}>
          <PieChartOutlined />
          <span>Tổng quát</span>
        </button>
        <button type="button" className={section === 'tuition' ? 'is-active' : undefined} onClick={() => selectSection('tuition')}>
          <DollarOutlined />
          <span>Học phí</span>
        </button>
      </aside>
      <div className="teacher-dashboard-content">
        {section === 'overview'
          ? <TeacherOverviewScreen flow={overview} embedded />
          : <TuitionSection />}
      </div>
    </main>
  )
}

function TuitionSection() {
  const classes = useTeacherClasses()
  const classFilter = useTeacherClassFilter()
  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false)
  const [params, setParams] = useSearchParams()
  const classId = params.get('classId') ?? classes.data?.[0]?.classId
  const selected = classes.data?.find(item => item.classId === classId)
  const settings = useClassSettingsQuery(selected?.classId)

  useEffect(() => {
    if (params.get('classId') || !classes.data?.[0]) return
    const firstClassId = classes.data[0].classId
    setParams((current) => {
      const next = new URLSearchParams(current)
      next.set('classId', firstClassId)
      next.set('section', 'tuition')
      return next
    }, { replace: true })
  }, [classes.data, params, setParams])

  function selectClass(value: string) {
    setParams((current) => {
      const next = new URLSearchParams(current)
      next.set('classId', value)
      next.set('section', 'tuition')
      return next
    })
    setIsClassDrawerOpen(false)
  }

  if (classes.isLoading) return <div className="teacher-tuition tuition-state"><Spin /></div>
  if (classes.isError) return <div className="teacher-tuition"><Alert type="error" title="Không thể tải danh sách lớp" action={<Button onClick={() => void classes.refetch()}>Thử lại</Button>} /></div>

  return (
    <div className={`teacher-tuition${isClassDrawerOpen ? ' has-left-drawer' : ''}`}>
      <div className="teacher-tuition__content">
        <header className="tuition-page-head">
          <TeacherClassSelector
            heading="Quản lí lớp"
            subtitle={settings.isLoading ? 'Đang tải khối và môn học…' : settings.isError
              ? <span>Không thể tải thông tin lớp. <Button type="link" onClick={() => void settings.refetch()}>Thử lại</Button></span>
              : [formatOverviewGradeLevel(settings.data?.gradeLevel), settings.data?.subject.subjectName].filter(Boolean).join(' · ') || 'Quản lý thanh toán học phí'}
            selectedClass={selected}
            classes={classes.data ?? []}
            filter={classFilter}
            variant="push"
            isOpen={isClassDrawerOpen}
            onOpen={() => setIsClassDrawerOpen(true)}
            onClose={() => setIsClassDrawerOpen(false)}
            onSelect={selectClass}
          />
          <div className="tuition-toolbar">
            {selected && (
              <>
                <Link to={`/classes/${selected.classId}/settings`}><Button icon={<SettingOutlined />}>Cài đặt lớp</Button></Link>
                <Link to={`/classes/${selected.classId}/approval-requests`}><Button icon={<TeamOutlined />}>Duyệt học viên</Button></Link>
              </>
            )}
          </div>
        </header>
        {selected
          ? <TeacherTuitionPanel key={selected.classId} classId={selected.classId} feeType={settings.data?.feeType} />
          : <Alert type="info" title="Chọn một lớp để quản lý học phí." />}
      </div>
    </div>
  )
}
