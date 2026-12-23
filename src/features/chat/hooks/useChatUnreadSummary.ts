import { useQuery } from '@tanstack/react-query'
import { fetchChatPreferences, fetchChatUnreadSummary } from '../api/chat.api'
import { chatQueryKeys } from './chatQueryKeys'

export function useChatUnreadSummary(userId?: string) {
  return useQuery({
    queryKey: chatQueryKeys.unreadSummary(userId ?? ''),
    queryFn: fetchChatUnreadSummary,
    enabled: Boolean(userId),
    staleTime: 15_000,
  })
}

export function useChatPreferences(userId?: string) {
  return useQuery({
    queryKey: chatQueryKeys.preferences(userId ?? ''),
    queryFn: fetchChatPreferences,
    enabled: Boolean(userId),
    staleTime: 30_000,
  })
}
