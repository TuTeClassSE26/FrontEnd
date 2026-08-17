import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { studentOverviewService } from '../services/studentOverviewService';
import type { StudentOverviewFlowController } from '../types/controllers';
import { isPendingEnrollmentStatus } from '../types/models';
import { useStudentClassTodos } from './useStudentClassTodos';

export function useStudentOverview(): StudentOverviewFlowController {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const selectedClassId = searchParams.get('classId')?.trim() || null;
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const query = useQuery({
    queryKey: ['student-overview', selectedClassId, statusFilter],
    queryFn: () => studentOverviewService.getStudentOverview(selectedClassId || undefined, statusFilter),
    staleTime: 5 * 60 * 1000,
    // The initial response chooses a default class and updates the URL. Keep that
    // response visible while the follow-up query for the canonical classId runs.
    placeholderData: (previousData) => previousData,
  });

  const classes = query.data?.classes ?? [];
  const defaultClassId = classes.find((item) => item.classId === query.data?.selectedClassId)?.classId ?? classes[0]?.classId;
  const isClassSelectionValid = !selectedClassId || classes.some((item) => item.classId === selectedClassId);
  const confirmedClassId = selectedClassId
    ? (isClassSelectionValid ? selectedClassId : null)
    : defaultClassId ?? null;
  const todo = useStudentClassTodos(confirmedClassId);

  useEffect(() => {
    if (!selectedClassId && defaultClassId) setSearchParams({ classId: defaultClassId }, { replace: true });
  }, [defaultClassId, selectedClassId, setSearchParams]);

  const handleSelectClass = (classId: string) => setSearchParams({ classId });

  const handleJoinClass = async (codeOrLink: string) => {
    const joinedClass = await studentOverviewService.joinClassByCodeOrLink(codeOrLink);
    if (!isPendingEnrollmentStatus(joinedClass.enrollmentStatus)) {
      setSearchParams({ classId: joinedClass.classId });
    }
    await queryClient.invalidateQueries({ queryKey: ['student-overview'] });
    return joinedClass;
  };

  const handlePreviewJoinClass = (codeOrLink: string) => (
    studentOverviewService.previewJoinClass(codeOrLink)
  );

  const handleFetchClassMembers = (classId: string) => (
    studentOverviewService.getClassMembers(classId)
  );

  const handleFetchClassGrades = (classId: string) => (
    studentOverviewService.getClassGrades(classId)
  );

  return {
    data: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error as Error | null,
    todo,
    selectedClassId: selectedClassId ?? defaultClassId ?? query.data?.selectedClassId,
    isClassSelectionValid,
    statusFilter,
    onStatusFilterChange: setStatusFilter,
    onSelectClass: handleSelectClass,
    onFetchClassMembers: handleFetchClassMembers,
    onFetchClassGrades: handleFetchClassGrades,
    onPreviewJoinClass: handlePreviewJoinClass,
    onJoinClass: handleJoinClass,
    refetch: query.refetch,
  };
}

export function useStudentOverviewFlow(): StudentOverviewFlowController {
  return useStudentOverview();
}
