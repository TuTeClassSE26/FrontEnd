import { useSearchParams } from 'react-router-dom'
import { TeacherDashboardScreen } from '../components/dashboard/TeacherDashboardScreen'
import { isTeacherDashboardSection, type TeacherDashboardSection } from '../types/teacherDashboard.types'
import './teacher-dashboard.css'

export default function TeacherDashboardPage() {
  const [params, setParams] = useSearchParams()
  const requested = params.get('section')
  const section: TeacherDashboardSection = isTeacherDashboardSection(requested) ? requested : 'overview'

  function changeSection(next: TeacherDashboardSection) {
    setParams(current => {
      const search = new URLSearchParams(current)
      if (next === 'overview') search.delete('section')
      else search.set('section', next)
      return search
    }, { replace: true })
  }

  return (
    <main className="teacher-dashboard">
      <TeacherDashboardScreen section={section} onSection={changeSection} />
    </main>
  )
}
