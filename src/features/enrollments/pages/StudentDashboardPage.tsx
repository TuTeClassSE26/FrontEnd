import { Navigate, useSearchParams } from 'react-router-dom'
import { ROUTES } from '@/shared/constants/routes'
import { StudentDashboardScreen } from '../components/dashboard/StudentDashboardScreen'
import { useStudentDashboard } from '../hooks/useStudentDashboard'
import type { StudentDashboardRange, StudentDashboardSection } from '../types/studentDashboard.types'

const sections: StudentDashboardSection[] = ['overview', 'attendance', 'scores', 'tuition']
const ranges: StudentDashboardRange[] = ['30d', '90d', 'all']

function readSection(params: URLSearchParams): StudentDashboardSection {
  const value = params.get('section')
  return sections.includes(value as StudentDashboardSection) ? value as StudentDashboardSection : 'overview'
}

function readRange(params: URLSearchParams): StudentDashboardRange {
  const value = params.get('range')
  return ranges.includes(value as StudentDashboardRange) ? value as StudentDashboardRange : '30d'
}

export default function StudentDashboardPage() {
  const [params, setParams] = useSearchParams()
  const section = readSection(params)
  const classId = params.get('classId')
  const range = readRange(params)
  const query = useStudentDashboard(classId, range)

  function write(next: { section?: StudentDashboardSection; classId?: string | null; range?: StudentDashboardRange }) {
    const nextSection = next.section ?? section
    const nextClass = next.classId !== undefined ? next.classId : classId
    const nextRange = next.range ?? range
    const search = new URLSearchParams()
    search.set('section', nextSection)
    if (nextClass) search.set('classId', nextClass)
    if (nextRange !== '30d') search.set('range', nextRange)
    setParams(search, { replace: true })
  }

  // Materials moved to their own page; keep old links (e.g. notifications) working.
  if (params.get('section') === 'materials') {
    return <Navigate to={`${ROUTES.studentMaterials}${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`} replace />
  }

  return (
    <StudentDashboardScreen
      section={section}
      classId={classId}
      range={range}
      query={query}
      onSection={(value) => write({ section: value })}
      onClass={(value) => write({ classId: value || null })}
      onRange={(value) => write({ range: value })}
    />
  )
}
