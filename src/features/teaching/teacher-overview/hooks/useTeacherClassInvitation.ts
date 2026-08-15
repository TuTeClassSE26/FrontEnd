import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '../../../../shared/constants/queryKeys';
import { teacherClassInvitationService } from '../services/teacherClassInvitationService';

export function useTeacherClassInvitation(classId: string | null) {
  return useQuery({
    queryKey: classId ? QUERY_KEYS.teacherClassActiveInvitation(classId) : ['teacher-classes', 'none', 'active-invitation'],
    queryFn: () => teacherClassInvitationService.getActive(classId!),
    enabled: classId !== null,
    retry: (attempt, error) => {
      const status = (error as { response?: { status?: number } }).response?.status;
      return status !== 401 && status !== 403 && status !== 404 && attempt < 1;
    },
  });
}
