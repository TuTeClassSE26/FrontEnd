import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '../../../../shared/constants/queryKeys';
import { teacherClassesService } from '../services/teacherClassesService';
import type { ClassStatusFilter } from '../types/teacher-classes.types';

export function useTeacherClasses(filter: ClassStatusFilter = 'All') {
  const status = filter === 'All' ? undefined : filter;
  return useQuery({
    queryKey: status ? QUERY_KEYS.teacherClassesMineByStatus(status) : QUERY_KEYS.teacherClassesMine,
    queryFn: () => teacherClassesService.getMine(filter),
    retry: (attempt, error) => {
      const status = (error as { response?: { status?: number } }).response?.status;
      return status !== 401 && status !== 403 && attempt < 1;
    },
  });
}
