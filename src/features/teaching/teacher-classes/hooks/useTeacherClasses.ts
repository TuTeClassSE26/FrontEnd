import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '../../../../shared/constants/queryKeys';
import { teacherClassesService } from '../services/teacherClassesService';

export function useTeacherClasses() {
  return useQuery({
    queryKey: QUERY_KEYS.teacherClassesMine,
    queryFn: () => teacherClassesService.getMine(),
    retry: (attempt, error) => {
      const status = (error as { response?: { status?: number } }).response?.status;
      return status !== 401 && status !== 403 && attempt < 1;
    },
  });
}
