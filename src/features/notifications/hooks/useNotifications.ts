import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProfileDetails } from '@/features/profile'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { startAppHub } from '@/services/realtime/appHubConnection'
import {
  fetchNotification,
  fetchNotifications,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/notifications.api'
import type { NotificationRole } from '../types/notification.types'
import { notificationQueryKeys, notificationTargetPath } from '../types/notification.types'

export function useNotifications(options?: {
  page?: number
  pageSize?: number
  group?: string
  status?: string
}) {
  const profile = useProfileDetails()
  const role: NotificationRole = profile.data?.roleName === 'Student' ? 'Student' : 'Teacher'
  const userId = profile.data?.userId ?? ''
  const page = options?.page ?? 1
  const pageSize = options?.pageSize ?? 10
  const group = options?.group ?? 'all'
  const status = options?.status ?? 'all'
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [selectedId, setSelectedId] = useState<string>()
  const [hasNewer, setHasNewer] = useState(false)
  const enabled = Boolean(userId)

  const listQuery = useQuery({
    queryKey: notificationQueryKeys.list(userId, page, pageSize, group, status),
    queryFn: () => fetchNotifications({
      page,
      pageSize,
      category: group,
      readStatus: status,
      role,
    }),
    enabled,
  })

  const unreadQuery = useQuery({
    queryKey: notificationQueryKeys.unread(userId),
    queryFn: fetchUnreadCount,
    enabled,
    refetchInterval: () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) return false
      return 60_000 + Math.floor(Math.random() * 8_000)
    },
  })

  const detailQuery = useQuery({
    queryKey: notificationQueryKeys.detail(userId, selectedId ?? ''),
    queryFn: () => fetchNotification(selectedId!, role),
    enabled: enabled && Boolean(selectedId),
  })

  useEffect(() => {
    if (!listQuery.isFetchedAfterMount) return
    if (page > 1 && listQuery.isRefetching) setHasNewer(true)
  }, [listQuery.isRefetching, listQuery.isFetchedAfterMount, page])

  useEffect(() => {
    const onFocus = () => {
      if (!userId) return
      void startAppHub()
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unread(userId) })
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [queryClient, userId])

  const readMutation = useMutation({
    mutationFn: markNotificationRead,
    onMutate: async id => {
      await queryClient.cancelQueries({ queryKey: notificationQueryKeys.all(userId) })
      const previousUnread = queryClient.getQueryData<number>(notificationQueryKeys.unread(userId))
      queryClient.setQueryData<number>(notificationQueryKeys.unread(userId), current =>
        Math.max(0, (current ?? 1) - 1))
      return { previousUnread, id }
    },
    onError: (_error, _id, context) => {
      if (context?.previousUnread != null) {
        queryClient.setQueryData(notificationQueryKeys.unread(userId), context.previousUnread)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all(userId) })
    },
  })

  const readAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: notificationQueryKeys.unread(userId) })
      const previousUnread = queryClient.getQueryData<number>(notificationQueryKeys.unread(userId))
      queryClient.setQueryData<number>(notificationQueryKeys.unread(userId), 0)
      return { previousUnread }
    },
    onError: (_error, _variables, context) => {
      if (context?.previousUnread != null) {
        queryClient.setQueryData(notificationQueryKeys.unread(userId), context.previousUnread)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all(userId) })
    },
  })

  const errorMessage = listQuery.error
    ? getApiErrorMessage(listQuery.error)
    : unreadQuery.error
      ? getApiErrorMessage(unreadQuery.error)
      : undefined

  return {
    role,
    items: listQuery.data?.items ?? [],
    totalCount: listQuery.data?.totalCount ?? 0,
    ready: enabled && !listQuery.isLoading,
    unread: unreadQuery.data ?? 0,
    selected: detailQuery.data,
    errorMessage,
    hasNewer,
    dismissNewer: () => setHasNewer(false),
    refresh: () => {
      setHasNewer(false)
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all(userId) })
    },
    open: (id: string) => {
      const item = listQuery.data?.items.find(entry => entry.id === id)
        ?? (detailQuery.data?.id === id ? detailQuery.data : undefined)
      const path = item ? notificationTargetPath(role, item) : null
      readMutation.mutate(id)
      if (path) {
        setSelectedId(undefined)
        navigate(path)
        return
      }
      setSelectedId(id)
    },
    close: () => setSelectedId(undefined),
    readAll: () => readAllMutation.mutate(),
    /**
     * Opening the bell counts as reading everything (Facebook-style): the badge clears at once.
     * Resolves with the ids that were unread at open time so the popover can still highlight them.
     */
    onBellOpen: async (): Promise<Set<string>> => {
      if (!userId) return new Set()
      void startAppHub()
      const [list, unreadCount] = await Promise.all([
        queryClient.fetchQuery({
          queryKey: notificationQueryKeys.list(userId, page, pageSize, group, status),
          queryFn: () => fetchNotifications({ page, pageSize, category: group, readStatus: status, role }),
          staleTime: 0,
        }),
        queryClient.fetchQuery({
          queryKey: notificationQueryKeys.unread(userId),
          queryFn: fetchUnreadCount,
          staleTime: 0,
        }),
      ]).catch(() => [undefined, 0] as const)
      const freshIds = new Set((list?.items ?? []).filter(item => !item.readAt).map(item => item.id))
      if (unreadCount > 0) readAllMutation.mutate()
      return freshIds
    },
  }
}
