import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { studentOverviewService } from '../services/studentOverviewService';
import type { StudentOverviewFlowController } from '../types/controllers';
import { isPendingEnrollmentStatus } from '../types/models';

export function useStudentOverview(): StudentOverviewFlowController {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const initialClassId = searchParams.get('classId');
  const [selectedClassId, setSelectedClassId] = useState<string | null>(initialClassId);

  const query = useQuery({
    queryKey: ['student-overview', selectedClassId],
    queryFn: () => studentOverviewService.getStudentOverview(selectedClassId || undefined),
    staleTime: 5 * 60 * 1000,
  });

  const handleSelectClass = (classId: string) => {
    setSelectedClassId(classId);
  };

  const handleJoinClass = async (codeOrLink: string) => {
    const joinedClass = await studentOverviewService.joinClassByCodeOrLink(codeOrLink);
    if (!isPendingEnrollmentStatus(joinedClass.enrollmentStatus)) {
      setSelectedClassId(joinedClass.classId);
    }
    await queryClient.invalidateQueries({ queryKey: ['student-overview'] });
    return joinedClass;
  };

  const handlePreviewJoinClass = (codeOrLink: string) => (
    studentOverviewService.previewJoinClass(codeOrLink)
  );

  return {
    data: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error as Error | null,
    selectedClassId: selectedClassId || query.data?.selectedClassId,
    onSelectClass: handleSelectClass,
    onPreviewJoinClass: handlePreviewJoinClass,
    onJoinClass: handleJoinClass,
    refetch: query.refetch,
  };
}

export function useStudentOverviewFlow(): StudentOverviewFlowController {
  return useStudentOverview();
}
