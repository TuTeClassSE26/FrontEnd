import type { QueryClient } from '@tanstack/react-query'
import { fetchChatMessages, fetchChatMessagesAround } from '../api/chat.api'
import { mergeMessageDtos } from './chatMapper'
import type { ChatMessageListDto } from '../types/chat.api'
import { chatQueryKeys } from '../hooks/chatQueryKeys'
import type { ChatChangedPayload } from '@/shared/services/realtime/appHubConnection'

const DEBOUNCE_MS = 400

type PendingSync = {
  timer?: number
  latestSequence: number
  created: boolean
  refreshIds: Set<string>
  hideIds: Set<string>
  pinChanged: boolean
  accessChanged: boolean
}

const pendingByConversation = new Map<string, PendingSync>()

function refetchPins(queryClient: QueryClient, userId: string, conversationId: string) {
  void queryClient.invalidateQueries({
    queryKey: chatQueryKeys.pins(userId, conversationId),
    refetchType: 'active',
  })
}

export function applyChatChanged(
  queryClient: QueryClient,
  userId: string,
  payload: ChatChangedPayload,
) {
  const conversationId = payload.conversationId
  if (!conversationId) {
    void queryClient.invalidateQueries({ queryKey: chatQueryKeys.all(userId), refetchType: 'active' })
    return
  }

  let pending = pendingByConversation.get(conversationId)
  if (!pending) {
    pending = {
      latestSequence: 0,
      created: false,
      refreshIds: new Set(),
      hideIds: new Set(),
      pinChanged: false,
      accessChanged: false,
    }
    pendingByConversation.set(conversationId, pending)
  }
  if (typeof payload.latestSequence === 'number' && payload.latestSequence > pending.latestSequence) {
    pending.latestSequence = payload.latestSequence
  }
  const changeType = payload.changeType ?? 'message-created'
  if (changeType === 'message-created') pending.created = true
  if ((changeType === 'message-recalled' || changeType === 'reaction-changed' || changeType === 'message-pinned' || changeType === 'message-unpinned') && payload.messageId) {
    pending.refreshIds.add(payload.messageId)
  }
  if (changeType === 'message-hidden-for-me' && payload.messageId) pending.hideIds.add(payload.messageId)
  if (changeType === 'message-pinned' || changeType === 'message-unpinned') pending.pinChanged = true
  if (changeType === 'access-changed') pending.accessChanged = true

  window.clearTimeout(pending.timer)
  pending.timer = window.setTimeout(() => {
    pendingByConversation.delete(conversationId)
    void flushConversation(queryClient, userId, conversationId, pending)
  }, DEBOUNCE_MS)
}

export function catchUpChatCaches(queryClient: QueryClient, userId: string) {
  void queryClient.invalidateQueries({
    queryKey: [...chatQueryKeys.all(userId), 'conversations'],
    refetchType: 'active',
  })
  void queryClient.invalidateQueries({
    queryKey: [...chatQueryKeys.all(userId), 'pins'],
    refetchType: 'active',
  })
  const queries = queryClient.getQueriesData<ChatMessageListDto>({
    queryKey: [...chatQueryKeys.all(userId), 'messages'],
  })
  for (const [key, data] of queries) {
    const conversationId = key[3]
    if (typeof conversationId !== 'string') continue
    const loaded = maxLoadedSequence(data)
    if (loaded <= 0) continue
    void mergeAfterSequence(queryClient, userId, conversationId, loaded)
  }
}

export function invalidateChatConversationLists(queryClient: QueryClient, userId: string) {
  void queryClient.invalidateQueries({
    queryKey: [...chatQueryKeys.all(userId), 'conversations'],
    refetchType: 'active',
  })
}

async function flushConversation(
  queryClient: QueryClient,
  userId: string,
  conversationId: string,
  pending: PendingSync,
) {
  const cached = queryClient.getQueryData<ChatMessageListDto>(chatQueryKeys.messages(userId, conversationId))

  if (pending.accessChanged) {
    void queryClient.invalidateQueries({ queryKey: chatQueryKeys.messages(userId, conversationId), refetchType: 'active' })
    refetchPins(queryClient, userId, conversationId)
    invalidateChatConversationLists(queryClient, userId)
    return
  }

  if (!cached) {
    if (pending.pinChanged) refetchPins(queryClient, userId, conversationId)
    if (!pending.hideIds.size) invalidateChatConversationLists(queryClient, userId)
    return
  }

  if (pending.hideIds.size > 0) {
    queryClient.setQueryData<ChatMessageListDto>(chatQueryKeys.messages(userId, conversationId), current => ({
      items: (current?.items ?? []).filter(item => !pending.hideIds.has(item.messageId)),
      hasMore: current?.hasMore ?? false,
      nextBeforeSequence: current?.nextBeforeSequence ?? null,
    }))
  }

  if (pending.created) {
    const loaded = maxLoadedSequence(cached)
    if (loaded <= 0) {
      void queryClient.invalidateQueries({ queryKey: chatQueryKeys.messages(userId, conversationId), refetchType: 'active' })
    } else if (pending.latestSequence <= 0 || pending.latestSequence > loaded) {
      await mergeAfterSequence(queryClient, userId, conversationId, loaded)
    }
  }

  for (const messageId of pending.refreshIds) {
    try {
      const page = await fetchChatMessagesAround(conversationId, messageId)
      queryClient.setQueryData<ChatMessageListDto>(chatQueryKeys.messages(userId, conversationId), current => ({
        items: mergeMessageDtos([...(current?.items ?? []), ...page.items]),
        hasMore: current?.hasMore ?? page.hasMore,
        nextBeforeSequence: current?.nextBeforeSequence ?? page.nextBeforeSequence ?? null,
      }))
    } catch {
      void queryClient.invalidateQueries({ queryKey: chatQueryKeys.messages(userId, conversationId), refetchType: 'active' })
    }
  }

  if (pending.pinChanged) {
    refetchPins(queryClient, userId, conversationId)
  }

  if (!pending.hideIds.size || pending.created || pending.refreshIds.size > 0 || pending.pinChanged) {
    invalidateChatConversationLists(queryClient, userId)
  }
}

async function mergeAfterSequence(
  queryClient: QueryClient,
  userId: string,
  conversationId: string,
  afterSequence: number,
) {
  try {
    const page = await fetchChatMessages(conversationId, { afterSequence })
    queryClient.setQueryData<ChatMessageListDto>(chatQueryKeys.messages(userId, conversationId), current => ({
      items: mergeMessageDtos([...(current?.items ?? []), ...page.items]),
      hasMore: current?.hasMore ?? page.hasMore,
      nextBeforeSequence: current?.nextBeforeSequence ?? page.nextBeforeSequence ?? null,
    }))
  } catch {
    void queryClient.invalidateQueries({ queryKey: chatQueryKeys.messages(userId, conversationId), refetchType: 'active' })
  }
}

function maxLoadedSequence(data: ChatMessageListDto | undefined) {
  if (!data?.items.length) return 0
  return data.items.reduce((max, item) => Math.max(max, item.sequence ?? 0), 0)
}
