import { useParams } from 'react-router-dom';
import { ClassSettingsScreen } from '../../features/teaching/class-settings/components/ClassSettingsScreen';
import { useClassSettingsFlow } from '../../features/teaching/class-settings/hooks/useClassSettingsFlow';

export function TeacherClassSettingsPage() {
  const { classId } = useParams<{ classId: string }>();
  const flow = useClassSettingsFlow(classId);

  return <ClassSettingsScreen flow={flow} />;
}
