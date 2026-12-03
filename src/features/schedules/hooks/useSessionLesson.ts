import { useMutation, useQueryClient } from '@tanstack/react-query'
import { schedulesApi } from '../api/schedules.api'
import type { UpdateSessionLessonPayload } from '../types/schedule.types'
import { scheduleQueryKeys } from './scheduleQueryKeys'

/** Teacher edit of a session's title, content and private note. */
export function useUpdateSessionLessonMutation(sessionId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateSessionLessonPayload) => schedulesApi.updateSessionLesson(sessionId, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: scheduleQueryKeys.sessionDetail(sessionId) })
      await queryClient.invalidateQueries({ queryKey: scheduleQueryKeys.calendars() })
    },
  })
}
