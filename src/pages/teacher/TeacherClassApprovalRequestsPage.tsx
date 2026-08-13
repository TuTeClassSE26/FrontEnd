import { useParams } from 'react-router-dom';
import { ClassApprovalRequestsPlaceholder } from '../../features/teaching/class-approvals/components/ClassApprovalRequestsPlaceholder';

export function TeacherClassApprovalRequestsPage() {
  const { classId } = useParams();
  return <ClassApprovalRequestsPlaceholder classId={classId} />;
}
