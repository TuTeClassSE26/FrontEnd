import { useState } from 'react'
import { Alert, Button, Spin } from 'antd'
import { Link, useSearchParams } from 'react-router-dom'
import { ROUTES } from '@/shared/constants/routes'
import { useTeacherClasses } from '@/features/classes/hooks/useTeacherClasses'
import { useTeacherClassFilter } from '@/features/classes/hooks/useTeacherClassFilter'
import { TeacherClassSelector } from '@/features/classes/components/overview/TeacherClassSelector'
import { useClassSettingsQuery } from '@/features/classes/hooks/useClassSettingsQueries'
import { TeacherTuitionPanel } from '@/features/tuition'
import '@/features/tuition/tuition.css'

export default function TeacherClassFeePage() {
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
