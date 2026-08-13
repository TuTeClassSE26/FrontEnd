import { useParams } from 'react-router-dom';
import { ClassSettingsPlaceholder } from '../../features/teaching/class-settings/components/ClassSettingsPlaceholder';

export function TeacherClassSettingsPage() {
  const { classId } = useParams();
  return <ClassSettingsPlaceholder classId={classId} />;
}
