import { useParams } from 'react-router-dom';
import { ClassApprovalRequestsScreen } from '../../features/teaching/class-approvals/components/ClassApprovalRequestsScreen';
import { useJoinRequestsFlow } from '../../features/teaching/class-approvals/hooks/useJoinRequestsFlow';

export function TeacherClassApprovalRequestsPage() {
  const { classId } = useParams();
  const flow = useJoinRequestsFlow(classId);
  return <ClassApprovalRequestsScreen flow={flow} />;
}
