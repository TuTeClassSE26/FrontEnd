import { useQueryClient } from '@tanstack/react-query'
import { notification } from 'antd'
import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { chatConversationPath } from '@/shared/constants/routes'
import {
  isAppHubConnected,
  subscribeAppHubStarted,
  subscribeChatChanged,
  type ChatChangedPayload,
} from '@/services/realtime/appHubConnection'
import {
  fetchChatMessages,
  fetchChatMessagesAround,
  fetchChatUnreadSummary,
  fetchClassConversations,
} from '../api/chat.api'
import { chatQueryKeys } from '../hooks/chatQueryKeys'
import { useChatPreferences, useChatUnreadSummary } from '../hooks/useChatUnreadSummary'
import type { ChatConversationDto, ChatMessageDto, ChatMessageListDto } from '../types/chat.api'
import { isChatAudioPlaying, isChatRecording } from './chatAlertBusy'
import {
  enqueueChatAlert,
  markChatAlertBaseline,
  markChatCatchUp,
  noteChatSequence,
  resetChatAlerts,
  setChatAlertFlushHandler,
  type ChatAlertBatchItem,
} from './chatAlertDispatcher'
import { createChatAlertLeader } from './chatAlertLeader'
import {
  buildMergedToast,
  incomingMessages,
  isImportantEligible,
  shouldToastForConversation,
} from './chatAlertPolicy'
import { getCachedConversation, rememberConversations } from './chatConversationIndex'
import { getChatViewState } from './chatViewState'
import { useProfileDetails } from '@/features/profile'
import { getAccessToken } from '@/services/auth/tokenStorage'

export function ChatAlertHost() {
  const profile = useProfileDetails()
  const userId = profile.data?.userId
  // Chat belongs to teachers and students: the API answers 403 to administrators.
  if (!userId || !getAccessToken() || profile.data?.roleName === 'Admin') return null
  return <ChatAlertRuntime userId={userId} roleName={profile.data?.roleName ?? ''} />
}

export function ChatAlertRuntime({ userId, roleName }: { userId: string; roleName: string }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const summaryQuery = useChatUnreadSummary(userId)
  const prefsQuery = useChatPreferences(userId)
  const leaderRef = useRef<ReturnType<typeof createChatAlertLeader> | null>(null)
  const pathnameRef = useRef(location.pathname)
  pathnameRef.current = location.pathname

  useEffect(() => {
    if (summaryQuery.isSuccess) markChatAlertBaseline()
  }, [summaryQuery.isSuccess])

  useEffect(() => {
    const leader = createChatAlertLeader(userId)
    leaderRef.current = leader
    setChatAlertFlushHandler(batch => {
      void flushAlerts(batch, {
        userId,
        roleName,
        queryClient,
        navigate,
        pathname: () => pathnameRef.current,
        isLeader: () => leader.isLeader(),
        doNotDisturb: prefsQuery.data?.doNotDisturb ?? false,
      })
    })
    const unsubscribe = subscribeChatChanged((payload: ChatChangedPayload) => {
      enqueueChatAlert(payload)
    })
    return () => {
      unsubscribe()
      setChatAlertFlushHandler(null)
      leader.dispose()
      leaderRef.current = null
    }
  }, [userId, roleName, queryClient, navigate, prefsQuery.data?.doNotDisturb])

  useEffect(() => {
    let timer: number | undefined
    const clearTimer = () => {
      if (timer) window.clearTimeout(timer)
      timer = undefined
    }
    const schedule = () => {
      clearTimer()
      timer = window.setTimeout(tick, 30_000 + Math.random() * 30_000)
    }
    const refetchSummary = () => {
      void queryClient.invalidateQueries({ queryKey: chatQueryKeys.unreadSummary(userId) })
    }
    const tick = () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) return
      if (!isAppHubConnected()) refetchSummary()
      schedule()
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        refetchSummary()
        schedule()
        return
      }
      clearTimer()
    }
    const onOnline = () => {
      refetchSummary()
      schedule()
    }
    const onFocus = () => refetchSummary()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    window.addEventListener('focus', onFocus)
    schedule()
    return () => {
      clearTimer()
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('focus', onFocus)
    }
  }, [userId, queryClient])

  useEffect(() => {
    return subscribeAppHubStarted(({ reconnect }) => {
      if (!reconnect) return
      markChatCatchUp()
      void queryClient.invalidateQueries({ queryKey: chatQueryKeys.unreadSummary(userId) })
    })
  }, [userId, queryClient])

  useEffect(() => () => {
    resetChatAlerts()
  }, [userId])

  return null
}

async function flushAlerts(
  batch: ChatAlertBatchItem[],
  options: {
    userId: string
    roleName: string
    queryClient: ReturnType<typeof useQueryClient>
    navigate: ReturnType<typeof useNavigate>
    pathname: () => string
    isLeader: () => boolean
    doNotDisturb: boolean
  },
) {
  for (const item of batch) {
    noteChatSequence(item.conversationId, item.latestSequence)
  }
  if (!options.isLeader() || batch.length === 0) return

  const view = getChatViewState()
  const context = {
    visible: document.visibilityState === 'visible',
    focused: document.hasFocus(),
    doNotDisturb: options.doNotDisturb,
    recording: isChatRecording(),
    audioPlaying: isChatAudioPlaying(),
    pathname: options.pathname(),
    activeConversationId: view.activeConversationId,
    activeClassId: view.activeClassId,
    nearBottom: view.nearBottom,
  }

  const eligible: { conversation: ChatConversationDto; messages: ChatMessageDto[] }[] = []
  for (const item of batch) {
    if (!shouldToastForConversation(item.conversationId, context)) continue
    const conversation = await resolveConversation(item.conversationId, options.queryClient)
    if (!conversation) continue
    if (!shouldToastForConversation(item.conversationId, context, conversation.classId)) continue
    let page
    try {
      page = await fetchChatMessages(item.conversationId, { afterSequence: item.afterSequence })
    } catch {
      continue
    }
    const incoming = incomingMessages(page.items ?? [], options.userId)
    if (incoming.length === 0) continue
    const replyAuthors = await collectReplyAuthors(
      item.conversationId,
      options.userId,
      options.queryClient,
      incoming,
    )
    if (!isImportantEligible(conversation.kind, incoming, options.userId, replyAuthors)) continue
    eligible.push({ conversation, messages: incoming })
    const maxSeq = incoming.reduce((max, message) => Math.max(max, message.sequence ?? 0), item.latestSequence)
    noteChatSequence(item.conversationId, maxSeq)
  }

  if (eligible.length === 0) return

  await ensureClassNames(eligible.map(item => item.conversation), options.queryClient, options.userId)
  const toast = buildMergedToast(eligible.map(item => ({
    conversation: item.conversation,
    messages: item.messages,
    className: classNameOf(item.conversation, options.queryClient, options.userId),
  })))
  const target = eligible[0].conversation
  notification.info({
    message: toast.message,
    description: toast.lines.length > 0
      ? <div>{toast.lines.map(line => <div key={line}>{line}</div>)}</div>
      : undefined,
    placement: 'topRight',
    duration: 5,
    // Bấm vào để chuyển thẳng tới đúng lớp và đúng cuộc trò chuyện (kể cả khi đang lọc lớp khác).
    onClick: () => {
      notification.destroy()
      options.navigate(chatConversationPath(options.roleName, target.classId, target.conversationId))
    },
  })
}

async function resolveConversation(conversationId: string, queryClient: ReturnType<typeof useQueryClient>) {
  const cached = getCachedConversation(conversationId)
  if (cached) return cached
  const queries = queryClient.getQueriesData<ChatConversationDto[]>({
    predicate: query => Array.isArray(query.queryKey) && query.queryKey[2] === 'conversations',
  })
  for (const [, data] of queries) {
    const found = data?.find(item => item.conversationId === conversationId)
    if (found) {
      rememberConversations([found])
      return found
    }
  }
  try {
    const summary = await fetchChatUnreadSummary()
    for (const item of summary.classes) {
      const conversations = await fetchClassConversations(item.classId)
      const found = conversations.find(conversation => conversation.conversationId === conversationId)
      if (found) return found
    }
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      notification.warning({ message: 'Cuộc trò chuyện không còn khả dụng', placement: 'topRight' })
    }
  }
  return null
}

async function collectReplyAuthors(
  conversationId: string,
  userId: string,
  queryClient: ReturnType<typeof useQueryClient>,
  messages: ChatMessageDto[],
) {
  const authors = new Map<string, string>()
  const cached = queryClient.getQueryData<ChatMessageListDto>(chatQueryKeys.messages(userId, conversationId))
  for (const item of cached?.items ?? []) {
    authors.set(item.messageId, item.senderUserId)
  }
  for (const message of messages) {
    authors.set(message.messageId, message.senderUserId)
  }
  for (const message of messages) {
    const replyId = message.replyPreview?.messageId
    if (!replyId || authors.has(replyId)) continue
    try {
      const page = await fetchChatMessagesAround(conversationId, replyId, 1)
      for (const item of page.items) authors.set(item.messageId, item.senderUserId)
    } catch {
      // Ignore missing quote; Important still matches teacher/mention.
    }
  }
  return authors
}

async function ensureClassNames(
  conversations: ChatConversationDto[],
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string,
) {
  const known = (classId: string) => queryClient
    .getQueryData<{ classes?: { classId: string }[] }>(chatQueryKeys.unreadSummary(userId))
    ?.classes?.some(item => item.classId === classId)
  if (conversations.every(item => known(item.classId))) return
  try {
    const summary = await fetchChatUnreadSummary()
    queryClient.setQueryData(chatQueryKeys.unreadSummary(userId), summary)
  } catch {
    // Không lấy được tên lớp thì vẫn báo, chỉ thiếu tên lớp.
  }
}

function classNameOf(
  conversation: ChatConversationDto,
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string,
) {
  const summary = queryClient.getQueryData<{ classes?: { classId: string; className: string }[] }>(
    chatQueryKeys.unreadSummary(userId),
  )
  return summary?.classes?.find(item => item.classId === conversation.classId)?.className
    ?? ''
}
