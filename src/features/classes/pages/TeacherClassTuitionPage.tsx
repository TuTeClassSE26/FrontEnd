import { useEffect, useState, type ComponentType } from 'react'
import { Alert, Button, Input, Pagination, Select, Spin } from 'antd'
import { BarChartOutlined, CheckCircleOutlined, DollarOutlined, PieChartOutlined, ReadOutlined, SearchOutlined, TeamOutlined } from '@ant-design/icons'
import { Link, useSearchParams } from 'react-router-dom'
import { ROUTES } from '@/shared/constants/routes'
import { useTeacherClasses } from '@/features/classes/hooks/useTeacherClasses'
import { useTeacherClassFilter } from '@/features/classes/hooks/useTeacherClassFilter'
import { TeacherClassSelector } from '@/features/classes/components/overview/TeacherClassSelector'
import {
  DashboardAttendance,
  DashboardClasses,
  DashboardReports,
  DashboardStudents,
  DashboardSummary,
} from '@/features/classes/components/dashboard/TeacherDashboardOverview'
import { useClassSettingsQuery } from '@/features/classes/hooks/useClassSettingsQueries'
import { TeacherTuitionPanel } from '@/features/tuition'
import type { TeacherOwnedClass } from '@/features/classes/types/class.types'
import './teacher-dashboard.css'
import '@/features/tuition/tuition.css'

type DashboardSection = 'overview' | 'students' | 'classes' | 'attendance' | 'tuition' | 'reports'

const SECTIONS: Array<{ id: DashboardSection; label: string; icon: ComponentType }> = [
  { id: 'overview', label: 'Tổng quát', icon: PieChartOutlined },
  { id: 'students', label: 'Học sinh', icon: TeamOutlined },
  { id: 'classes', label: 'Lớp học', icon: ReadOutlined },
  { id: 'attendance', label: 'Điểm danh', icon: CheckCircleOutlined },
  { id: 'tuition', label: 'Học phí', icon: DollarOutlined },
  { id: 'reports', label: 'Báo cáo', icon: BarChartOutlined },
]

function readSection(params: URLSearchParams): DashboardSection {
  const value = params.get('section')
  return SECTIONS.some(item => item.id === value) ? value as DashboardSection : 'overview'
}

export default function TeacherClassTuitionPage() {
  const [params, setParams] = useSearchParams()
  const section = readSection(params)

  function selectSection(next: DashboardSection) {
    setParams((current) => {
      const search = new URLSearchParams(current)
      search.set('section', next)
      search.delete('classId')
      return search
    }, { replace: true })
  }

  return (
    <main className="teacher-dashboard">
      <aside aria-label="Mục dashboard">
        {SECTIONS.map(item => {
          const Icon = item.icon
          return (
            <button key={item.id} type="button" className={section === item.id ? 'is-active' : undefined} onClick={() => selectSection(item.id)}>
              <Icon />
              <span>{item.label}</span>
            </button>
          )
        })}
      </aside>
      <div className="teacher-dashboard-content">
        {section === 'overview' ? <DashboardSummary /> : null}
        {section === 'students' ? <DashboardStudents /> : null}
        {section === 'classes' ? <DashboardClasses /> : null}
        {section === 'attendance' ? <DashboardAttendance /> : null}
        {section === 'tuition' ? <TuitionSection /> : null}
        {section === 'reports' ? <DashboardReports /> : null}
      </div>
    </main>
  )
}

export function TeacherClassFeePage() {
  const [params, setParams] = useSearchParams()
  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false)
  const classId = params.get('classId') ?? ''
  const classes = useTeacherClasses()
  const classFilter = useTeacherClassFilter()
  const settings = useClassSettingsQuery(classId || undefined)
  const owned = (classes.data ?? []).find(item => item.classId === classId) ?? null

  function selectClass(nextClassId: string) {
    setParams((current) => {
      const next = new URLSearchParams(current)
      next.set('classId', nextClassId)
      return next
    }, { replace: true })
    setIsClassDrawerOpen(false)
  }

  let body
  if (classes.isLoading || (Boolean(classId) && settings.isLoading)) {
    body = <div className="tuition-state"><Spin /> Đang tải học phí…</div>
  } else if (classes.isError) {
    body = <Alert type="error" showIcon title="Không thể tải danh sách lớp" action={<Button onClick={() => void classes.refetch()}>Thử lại</Button>} />
  } else if (!classId) {
    body = (
      <Alert
        type="info"
        showIcon
        title="Hãy mở một lớp để xem học phí."
        action={<Link to={ROUTES.teacherClasses}><Button>Về trang chủ</Button></Link>}
      />
    )
  } else if (!owned) {
    body = <Alert type="warning" showIcon title="Không tìm thấy lớp này." />
  } else {
    body = (
      <>
        {settings.isError ? <Alert type="error" showIcon title="Không thể tải cài đặt học phí" action={<Button onClick={() => void settings.refetch()}>Thử lại</Button>} /> : null}
        <TeacherTuitionPanel classId={classId} feeType={settings.data?.feeType} />
      </>
    )
  }

  return (
    <main className={`teacher-tuition${isClassDrawerOpen ? ' has-left-drawer' : ''}`}>
      <div className="teacher-tuition__content">
        <header className="tuition-page-head">
          <TeacherClassSelector
            heading="Học phí"
            subtitle="Biểu đồ và bảng học phí của lớp đang mở"
            selectedClass={owned}
            classes={classes.data ?? []}
            filter={classFilter}
            variant="push"
            isOpen={isClassDrawerOpen}
            onOpen={() => setIsClassDrawerOpen(true)}
            onClose={() => setIsClassDrawerOpen(false)}
            onSelect={selectClass}
          />
        </header>
        {body}
      </div>
    </main>
  )
}

function TuitionSection() {
  const classes = useTeacherClasses()
  const [search, setSearch] = useState('')
  const [classId, setClassId] = useState('all')
  const [page, setPage] = useState(1)
  const [seen, setSeen] = useState('all|')
  const owned = classes.data ?? []
  const query = search.trim().toLowerCase()
  const filtered = owned.filter(item => {
    if (classId !== 'all' && item.classId !== classId) return false
    return !query || item.className.toLowerCase().includes(query)
  })
  const resetKey = `${classId}|${query}`
  if (seen !== resetKey) {
    setSeen(resetKey)
    setPage(1)
  }
  const pageCount = Math.max(1, Math.ceil(filtered.length / 1))
  const hashId = window.location.hash.replace('#', '')
  const hashClassId = hashId.startsWith('tuition-') ? decodeURIComponent(hashId.slice('tuition-'.length)) : ''
  const hashIndex = hashClassId ? filtered.findIndex(item => item.classId === hashClassId) : -1
  const [hashApplied, setHashApplied] = useState(false)
  if (!hashApplied && hashIndex >= 0 && hashIndex + 1 !== page) {
    setHashApplied(true)
    setPage(hashIndex + 1)
  }
  if (page > pageCount) setPage(pageCount)
  const safePage = Math.min(page, pageCount)
  const current = filtered[safePage - 1]

  useEffect(() => {
    const id = window.location.hash.replace('#', '')
    if (!id) return
    document.getElementById(id)?.scrollIntoView({ block: 'start' })
  }, [current?.classId])

  if (classes.isLoading) return <div className="teacher-tuition tuition-state"><Spin /> Đang tải danh sách lớp…</div>
  if (classes.isError) return <div className="teacher-tuition"><Alert type="error" showIcon title="Không thể tải danh sách lớp" action={<Button onClick={() => void classes.refetch()}>Thử lại</Button>} /></div>
  if (owned.length === 0) return <Alert type="info" showIcon title="Bạn chưa có lớp nào." />

  return (
    <div className="teacher-tuition">
      <div className="teacher-tuition__content">
        <section className="teacher-dashboard-panel">
          <div className="teacher-dashboard-toolbar">
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Tìm theo tên lớp"
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
            <Select
              aria-label="Lọc lớp"
              value={classId}
              onChange={setClassId}
              options={[{ value: 'all', label: 'Tất cả lớp' }, ...owned.map(item => ({ value: item.classId, label: item.className }))]}
            />
            <span className="teacher-dashboard-toolbar__count">{filtered.length} kết quả</span>
          </div>
          {filtered.length === 0 || !current ? <p className="teacher-situation__empty">Không có kết quả phù hợp.</p> : <ClassTuition classItem={current} />}
          {filtered.length > 1 ? (
            <div className="teacher-dashboard-pager">
              <Pagination current={safePage} total={filtered.length} pageSize={1} showSizeChanger={false} onChange={setPage} />
            </div>
          ) : null}
        </section>
      </div>
    </div>
  )
}

function ClassTuition({ classItem }: { classItem: TeacherOwnedClass }) {
  const settings = useClassSettingsQuery(classItem.classId)
  return (
    <section className="teacher-dashboard-tuition" id={`tuition-${classItem.classId}`}>
      <h2>{classItem.className}</h2>
      <TeacherTuitionPanel classId={classItem.classId} feeType={settings.data?.feeType} />
    </section>
  )
}
