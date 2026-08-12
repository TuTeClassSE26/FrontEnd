import React from 'react';
import { useStudentOverviewFlow } from '../../features/student/studentoverview/hooks/useStudentOverview';
import { StudentOverviewScreen } from '../../features/student/studentoverview/components/StudentOverviewScreen';

export const StudentOverviewPage: React.FC = () => {
  const flow = useStudentOverviewFlow();
  return <StudentOverviewScreen flow={flow} />;
};

export default StudentOverviewPage;
