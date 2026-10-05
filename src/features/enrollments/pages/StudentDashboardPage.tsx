import { useSearchParams } from 'react-router-dom'
import { StudentDashboardScreen } from '../components/dashboard/StudentDashboardScreen'
import { useStudentDashboard } from '../hooks/useStudentDashboard'
import type { StudentDashboardRange, StudentDashboardSection } from '../types/studentDashboard.types'

const sections: StudentDashboardSection[] = ['overview', 'attendance', 'scores']
const ranges: StudentDashboardRange[] = ['30d', '90d', 'all']

export default function StudentDashboardPage() {
  const [params, setParams] = useSearchParams()
  const classId = params.get('classId')
  const sectionValue = params.get('section')
  const rangeValue = params.get('range')
  const section = sections.includes(sectionValue as StudentDashboardSection) ? sectionValue as StudentDashboardSection : 'overview'
  const range = ranges.includes(rangeValue as StudentDashboardRange) ? rangeValue as StudentDashboardRange : '30d'
  const query = useStudentDashboard(classId, range)

  const update = (next: { section?: StudentDashboardSection; classId?: string; range?: StudentDashboardRange }) => {
    const value = new URLSearchParams()
    const selectedSection = next.section ?? section
    const selectedClass = next.classId === undefined ? classId : next.classId
    const selectedRange = next.range ?? range
    if (selectedSection !== 'overview') value.set('section', selectedSection)
    if (selectedClass) value.set('classId', selectedClass)
    if (selectedRange !== '30d') value.set('range', selectedRange)
    setParams(value, { replace: true })
  }

  return (
    <StudentDashboardScreen
      section={section}
      classId={classId}
      range={range}
      query={query}
      onSection={value => update({ section: value })}
      onClass={value => update({ classId: value })}
      onRange={value => update({ range: value })}
    />
  )
}
