import { useQueryClient } from '@tanstack/react-query'
import { type PropsWithChildren, useEffect, useRef } from 'react'
import { useProfileDetails } from '@/features/profile'
import { notificationQueryKeys } from '@/features/notifications/types/notification.types'
import { applyChatChanged, catchUpChatCaches, invalidateChatConversationLists } from '@/features/chat/services/chatRealtimeSync'
import { markChatCatchUp } from '@/features/chat/services/chatAlertDispatcher'
import { forgetConversations } from '@/features/chat/services/chatConversationIndex'
import { getAccessToken } from '@/services/auth/tokenStorage'
import {
  startAppHub,
  stopAppHub,
  subscribeChatChanged,
  subscribeChatReadChanged,
  subscribeInboxChanged,
} from '@/shared/services/realtime/appHubConnection'

export function RealtimeProvider({ children }: PropsWithChildren) {
  const profile = useProfileDetails()
  const userId = profile.data?.userId
  const queryClient = useQueryClient()
  const inboxDebounceRef = useRef<number | undefined>(undefined)
  const readDebounceRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!userId || !getAccessToken()) {
      void stopAppHub()
      forgetConversations()
      return
    }
    void startAppHub()
    const unsubscribeInbox = subscribeInboxChanged(() => {
      window.clearTimeout(inboxDebounceRef.current)
      inboxDebounceRef.current = window.setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all(userId), refetchType: 'active' })
        void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unread(userId) })
      }, 750)
    })
    const unsubscribeChat = subscribeChatChanged(payload => {
      applyChatChanged(queryClient, userId, payload)
    })
    const unsubscribeRead = subscribeChatReadChanged(() => {
      window.clearTimeout(readDebounceRef.current)
      readDebounceRef.current = window.setTimeout(() => {
        invalidateChatConversationLists(queryClient, userId)
      }, 750)
    })
    return () => {
      unsubscribeInbox()
      unsubscribeChat()
      unsubscribeRead()
      window.clearTimeout(inboxDebounceRef.current)
      window.clearTimeout(readDebounceRef.current)
    }
  }, [userId, queryClient])

  useEffect(() => {
    const catchUp = () => {
      if (!userId || !getAccessToken()) return
      void startAppHub()
      markChatCatchUp()
      catchUpChatCaches(queryClient, userId)
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') catchUp()
    }
    const onOnline = () => {
      catchUp()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
    }
  }, [userId, queryClient])

  useEffect(() => () => {
    void stopAppHub()
  }, [])

  return children
}
