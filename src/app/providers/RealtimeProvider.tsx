import { useQueryClient } from '@tanstack/react-query'
import { type PropsWithChildren, useEffect, useRef } from 'react'
import { useProfileDetails } from '@/features/profile'
import { notificationQueryKeys } from '@/features/notifications/types/notification.types'
import { getAccessToken } from '@/services/auth/tokenStorage'
import { startAppHub, stopAppHub, subscribeInboxChanged } from '@/shared/services/realtime/appHubConnection'

export function RealtimeProvider({ children }: PropsWithChildren) {
  const profile = useProfileDetails()
  const userId = profile.data?.userId
  const queryClient = useQueryClient()
  const debounceRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!userId || !getAccessToken()) {
      void stopAppHub()
      return
    }
    void startAppHub()
    const unsubscribe = subscribeInboxChanged(() => {
      window.clearTimeout(debounceRef.current)
      debounceRef.current = window.setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all(userId), refetchType: 'active' })
        void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unread(userId) })
      }, 750)
    })
    return () => {
      unsubscribe()
      window.clearTimeout(debounceRef.current)
    }
  }, [userId, queryClient])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && getAccessToken()) void startAppHub()
    }
    const onOnline = () => {
      if (getAccessToken()) void startAppHub()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
    }
  }, [])

  useEffect(() => () => {
    void stopAppHub()
  }, [])

  return children
}
