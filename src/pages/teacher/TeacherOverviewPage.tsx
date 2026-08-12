import { TeacherOverviewScreen } from '../../features/teaching/teacher-overview/components/TeacherOverviewScreen';
import { useTeacherOverviewFlow } from '../../features/teaching/teacher-overview/hooks/useTeacherOverviewFlow';

export function TeacherOverviewPage() {
  const flow = useTeacherOverviewFlow();
  return <TeacherOverviewScreen flow={flow} />;
}
