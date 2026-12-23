import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { schedulesApi } from '../api/schedules.api'
import type { CreateSessionCommentPayload } from '../types/sessionComment.types'
import { scheduleQueryKeys } from './scheduleQueryKeys'

export function useSessionComments(sessionId: string) {
  return useQuery({
    queryKey: scheduleQueryKeys.sessionComments(sessionId),
    queryFn: () => schedulesApi.getSessionComments(sessionId),
    enabled: Boolean(sessionId),
    staleTime: 15 * 1000,
  })
}

/** Create, edit and delete mutations of a session's comment thread; each refreshes the thread. */
export function useSessionCommentMutations(sessionId: string) {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: scheduleQueryKeys.sessionComments(sessionId) })

  const create = useMutation({
    mutationFn: (payload: CreateSessionCommentPayload) => schedulesApi.createSessionComment(sessionId, payload),
    onSuccess: refresh,
  })
  const update = useMutation({
    mutationFn: ({ commentId, content }: { commentId: string; content: string }) =>
      schedulesApi.updateSessionComment(sessionId, commentId, { content }),
    onSuccess: refresh,
  })
  const remove = useMutation({
    mutationFn: (commentId: string) => schedulesApi.deleteSessionComment(sessionId, commentId),
    onSuccess: refresh,
  })

  return { create, update, remove }
}
