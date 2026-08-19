import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getClassMembers, joinClass, previewJoinClass } from '../api/membership.api'

export function useClassMembers(classId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: ['student', 'members', classId],
    queryFn: () => getClassMembers(classId!),
    enabled: enabled && Boolean(classId),
  })
}

export function useJoinClass() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: joinClass,
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['student', 'overview'] }),
  })
}

export function usePreviewJoinClass() {
  return useMutation({ mutationFn: previewJoinClass })
}
