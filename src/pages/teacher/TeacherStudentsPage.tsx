import { TeacherStudentListScreen } from '../../features/teaching/teacher-students/components/TeacherStudentListScreen';
import { useTeacherStudentList } from '../../features/teaching/teacher-students/hooks/useTeacherStudentList';

export function TeacherStudentsPage() {
  const flow = useTeacherStudentList();
  return <TeacherStudentListScreen flow={flow} />;
}
