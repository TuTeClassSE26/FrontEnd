import { useStudentOverview } from '@/features/enrollments/hooks/useStudentOverview'
import { StudentOverviewScreen } from '@/features/enrollments/components/overview/StudentOverviewScreen'

export default function StudentClassesPage() {
  const flow = useStudentOverview()
  return <StudentOverviewScreen flow={flow} />
}
