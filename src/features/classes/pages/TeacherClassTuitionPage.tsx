import { Button, Spin, Alert } from 'antd'
import { SettingOutlined, TeamOutlined } from '@ant-design/icons'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTeacherClasses } from '@/features/classes/hooks/useTeacherClasses'
import { useTeacherClassFilter } from '@/features/classes/hooks/useTeacherClassFilter'
import { TeacherClassSelector } from '@/features/classes/components/overview/TeacherClassSelector'
import { formatOverviewGradeLevel } from '@/features/classes/utils/teacherOverviewPresentation'
import { useClassSettingsQuery } from '@/features/classes/hooks/useClassSettingsQueries'
import { TeacherTuitionPanel } from '@/features/tuition'
import { useTeacherTuitionStudents } from '../hooks/useTeacherTuitionStudents'
import '@/features/tuition/tuition.css'

export default function TeacherClassTuitionPage() {
  const classes = useTeacherClasses()
  const classFilter = useTeacherClassFilter()
  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false)
  const [params, setParams] = useSearchParams()
  const classId = params.get('classId') ?? classes.data?.[0]?.classId
  const selected = classes.data?.find(c => c.classId === classId)
  const settings = useClassSettingsQuery(selected?.classId)
  const students = useTeacherTuitionStudents(selected?.classId)
  useEffect(() => { if (!params.get('classId') && classes.data?.[0]) setParams({ classId: classes.data[0].classId }, { replace: true }) }, [classes.data, params, setParams])
  if (classes.isLoading) return <main className="teacher-tuition tuition-state"><Spin /></main>
  if (classes.isError) return <main className="teacher-tuition"><Alert type="error" title="Không thể tải danh sách lớp" action={<Button onClick={() => void classes.refetch()}>Thử lại</Button>} /></main>
  return <main className={`teacher-tuition${isClassDrawerOpen ? ' has-left-drawer' : ''}`}>
    <div className="teacher-tuition__content">
    <header className="tuition-page-head"><TeacherClassSelector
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
      onSelect={value => { setParams({ classId: value }); setIsClassDrawerOpen(false) }}
    />
      <div className="tuition-toolbar">
        {selected && <><Link to={`/classes/${selected.classId}/settings`}><Button icon={<SettingOutlined />}>Cài đặt lớp</Button></Link><Link to={`/classes/${selected.classId}/approval-requests`}><Button icon={<TeamOutlined />}>Duyệt học viên</Button></Link></>}
      </div>
    </header>
    {students.isError && <Alert type="error" title="Không thể tải học viên" action={<Button onClick={() => void students.refetch()}>Thử lại</Button>} />}
    {selected && !students.isError ? <TeacherTuitionPanel key={selected.classId} classId={selected.classId} feeType={settings.data?.feeType} students={students.data?.items} totalStudents={students.data?.totalCount} studentsLoading={students.isLoading} /> : <Alert type="info" title="Chọn một lớp để quản lý học phí." />}
    </div>
  </main>
}
