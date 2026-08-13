import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { createLogger } from '../../../../services/logger';
import { teacherStudentListService } from '../services/teacherStudentListService';
import type { StudentListStatusFilter, TeacherStudentListController } from '../types/student-list.types';

const logger = createLogger('TeacherStudentList');
const pageSize = 20;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readPage(value: string | null) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

function readStatus(value: string | null): StudentListStatusFilter {
  return value === 'Active' || value === 'Left' || value === 'Removed' ? value : 'all';
}

export function useTeacherStudentList(): TeacherStudentListController {
  const [searchParams, setSearchParams] = useSearchParams();
  const classId = searchParams.get('classId')?.trim() || null;
  const isClassIdValid = Boolean(classId && uuidPattern.test(classId));
  const status = readStatus(searchParams.get('status'));
  const page = readPage(searchParams.get('page'));
  const urlQuery = searchParams.get('q') ?? '';
  const [searchInput, setSearchInputState] = useState(urlQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(urlQuery);

  useEffect(() => { setSearchInputState(urlQuery); }, [urlQuery]);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const updateParams = (changes: Record<string, string | undefined>) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      Object.entries(changes).forEach(([key, value]) => {
        if (value) next.set(key, value);
        else next.delete(key);
      });
      return next;
    });
  };

  const query = useQuery({
    queryKey: ['teacher-class-students', classId, debouncedQuery, status, page, pageSize],
    enabled: isClassIdValid,
    retry: (attempt, error) => {
      const statusCode = (error as { status?: number }).status;
      return statusCode !== 401 && statusCode !== 403 && statusCode !== 404 && attempt < 1;
    },
    queryFn: () => teacherStudentListService.getStudents({
      classId: classId!, q: debouncedQuery || undefined, status: status === 'all' ? undefined : status, page, pageSize,
    }),
  });

  return {
    classId,
    isClassIdValid,
    searchInput,
    status,
    data: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error instanceof Error ? query.error : null,
    setSearchInput: (value) => {
      setSearchInputState(value);
      updateParams({ q: value.trim() || undefined, page: undefined });
      logger.info('search.changed', { classId, hasQuery: Boolean(value.trim()) });
    },
    setStatus: (value) => {
      updateParams({ status: value === 'all' ? undefined : value, page: undefined });
      logger.info('status.changed', { classId, status: value });
    },
    setPage: (nextPage) => updateParams({ page: nextPage === 1 ? undefined : String(nextPage) }),
    retry: () => { void query.refetch(); },
  };
}
