import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { studentOverviewService } from '../services/studentOverviewService';
import type { StudentOverviewFlowController } from '../types';

export function useStudentOverview(): StudentOverviewFlowController {
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['student-overview', selectedClassId],
    queryFn: () => studentOverviewService.getStudentOverview(selectedClassId || undefined),
    staleTime: 5 * 60 * 1000,
  });

  const handleSelectClass = (classId: string) => {
    setSelectedClassId(classId);
  };

  const handleJoinClass = async (codeOrLink: string) => {
    await studentOverviewService.joinClassByCodeOrLink(codeOrLink);
  };

  return {
    data: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error as Error | null,
    selectedClassId: selectedClassId || query.data?.selectedClassId,
    onSelectClass: handleSelectClass,
    onJoinClass: handleJoinClass,
    refetch: query.refetch,
  };
}

export function useStudentOverviewFlow(): StudentOverviewFlowController {
  return useStudentOverview();
}
