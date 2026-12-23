import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { message } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import {
  clearChatReaction,
  fetchChatMessages,
  fetchChatMessagesAround,
  fetchChatPins,
  fetchChatPreferences,
  fetchClassConversations,
  hideChatMessageForMe,
  pinChatMessage,
  recallChatMessage,
  sendChatMessage,
  setChatReaction,
  unpinChatMessage,
  updateChatPreferences,
  updateChatReadState,
  uploadChatAttachment,
} from '../api/chat.api'
import { formatChatFileSize, groupMessages, mapConversationDto, mapMessageDto, mergeMessageDtos } from '../services/chatMapper'
import { invalidateChatMediaLibrary } from '../services/chatRealtimeSync'
import { setChatViewNearBottom, setChatViewState } from '../services/chatViewState'
import type { ChatAttachmentDto, ChatContentPartDto, ChatMessageDto, ChatMessageListDto, ChatReplyPreviewDto } from '../types/chat.api'
import type {
  ChatInfoTab,
  ChatMessage,
  ChatPendingAttachment,
  ChatPendingMention,
  ChatThreadController,
  ChatViewer,
} from '../types/chat.types'
import { buildChatContentParts, filterConversations, pickDefaultConversation, shouldClearOlderLoading, sortConversations } from '../utils/chat.utils'
import { chatQueryKeys } from './chatQueryKeys'

const MAX_CHAT_FILES = 5
const MAX_CHAT_TOTAL_BYTES = 40 * 1024 * 1024
const PIN_LIMIT_MESSAGE = 'Chỉ được ghim tối đa 3 tin nhắn. Hãy bỏ ghim một tin trước.'
const MOBILE_CHAT_QUERY = '(max-width: 760px)'

interface UseClassChatOptions {
  classId: string | null
  className: string
  subject: string
  viewer: ChatViewer
  userId: string | undefined
  senderName: string
  extraLoading?: boolean
  extraError?: string | null
  onRetry?: () => void
  requestedConversationId?: string | null
  requestedMessageId?: string | null
  onConversationChange?: (conversationId: string | null, replace?: boolean) => void
  onRequestedMessageConsumed?: () => void
}

interface ConversationDraft {
  text: string
  reply: ChatMessage | null
  mentions: ChatPendingMention[]
}

export function useClassChat({
  classId,
  className,
  subject,
  viewer,
  userId,
  senderName,
  extraLoading = false,
  extraError = null,
  onRetry,
  requestedConversationId = null,
  requestedMessageId = null,
  onConversationChange,
  onRequestedMessageConsumed,
}: UseClassChatOptions) {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(requestedConversationId)
  const [isMobileThreadOpen, setMobileThreadOpen] = useState(false)
  const [infoTab, setInfoTab] = useState<ChatInfoTab>('overview')
  const [draft, setDraft] = useState('')
  const [sendError, setSendError] = useState<string | null>(null)
  const [pendingAttachments, setPendingAttachments] = useState<ChatPendingAttachment[]>([])
  const [replyTarget, setReplyTarget] = useState<ChatMessage | null>(null)
  const [pendingMentions, setPendingMentions] = useState<ChatPendingMention[]>([])
  const [highlightMessageId, setHighlightMessageId] = useState<string | null>(null)
  const [pinsExpanded, setPinsExpanded] = useState(false)
  const pendingClientId = useRef<string | null>(null)
  const pendingAttachmentsRef = useRef(pendingAttachments)
  const draftsRef = useRef<Record<string, ConversationDraft>>({})
  const loadingOlderRef = useRef(false)
  const loadingOlderConversationRef = useRef<string | null>(null)
  const [isLoadingOlder, setIsLoadingOlder] = useState(false)
  const nearBottomRef = useRef(true)
  const missingConversationRef = useRef<string | null>(null)
  const jumpedMessageRef = useRef<string | null>(null)
  const appliedRequestedConversationRef = useRef<string | null>(null)
  const mobileClosedByUserRef = useRef(false)
  const optimisticOutgoingRef = useRef<ChatMessageDto[]>([])
  const [optimisticTick, setOptimisticTick] = useState(0)
  pendingAttachmentsRef.current = pendingAttachments

  useEffect(() => {
    setActiveId(null)
    setMobileThreadOpen(false)
    mobileClosedByUserRef.current = false
    appliedRequestedConversationRef.current = null
    setSearch('')
    setUnreadOnly(false)
    setDraft('')
    setReplyTarget(null)
    setPendingMentions([])
    setInfoTab('overview')
    setSendError(null)
    draftsRef.current = {}
    optimisticOutgoingRef.current = []
  }, [classId])

  const conversationsQuery = useQuery({
    queryKey: chatQueryKeys.conversations(userId ?? '', classId ?? ''),
    queryFn: () => fetchClassConversations(classId!),
    enabled: Boolean(userId && classId),
  })

  const preferencesQuery = useQuery({
    queryKey: chatQueryKeys.preferences(userId ?? ''),
    queryFn: fetchChatPreferences,
    enabled: Boolean(userId),
  })

  const conversations = useMemo(
    () => sortConversations((conversationsQuery.data ?? []).map(item => mapConversationDto(item, viewer))),
    [conversationsQuery.data, viewer],
  )

  const filteredConversations = useMemo(
    () => filterConversations(conversations, search, unreadOnly),
    [conversations, search, unreadOnly],
  )
  const activeConversation = conversations.find(item => item.id === activeId)
    ?? pickDefaultConversation(conversations)
  const resolvedActiveId = activeConversation?.id ?? null
  const lastSequence = activeConversation?.lastSequence ?? 0

  useEffect(() => {
    if (!conversationsQuery.isSuccess) return
    if (!requestedConversationId) {
      missingConversationRef.current = null
      appliedRequestedConversationRef.current = null
      return
    }
    const found = conversations.some(item => item.id === requestedConversationId)
    if (found) {
      missingConversationRef.current = null
      const isNewRequest = appliedRequestedConversationRef.current !== requestedConversationId
      appliedRequestedConversationRef.current = requestedConversationId
      if (isNewRequest) {
        // Router navigation is a transition; local selection can render before
        // the URL catches up. Do not reapply an already handled (old) URL.
        setActiveId(requestedConversationId)
        mobileClosedByUserRef.current = false
        setMobileThreadOpen(true)
      }
      return
    }
    if (missingConversationRef.current === requestedConversationId) return
    missingConversationRef.current = requestedConversationId
    void message.warning('Cuộc trò chuyện không còn khả dụng')
    onConversationChange?.(null, true)
  }, [conversations, conversationsQuery.isSuccess, onConversationChange, requestedConversationId])

  useEffect(() => {
    const media = window.matchMedia(MOBILE_CHAT_QUERY)
    const onChange = (event: MediaQueryListEvent) => {
      if (!event.matches) return
      mobileClosedByUserRef.current = true
      setMobileThreadOpen(false)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    jumpedMessageRef.current = null
  }, [requestedMessageId])

  useEffect(() => {
    nearBottomRef.current = true
    setChatViewState(resolvedActiveId, true, classId ?? null)
    return () => setChatViewState(null)
  }, [resolvedActiveId, classId])

  useEffect(() => {
    setPendingAttachments(current => {
      current.forEach(item => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
      })
      return []
    })
    setSendError(null)
    setHighlightMessageId(null)
    setPinsExpanded(false)
    setIsLoadingOlder(false)
    loadingOlderRef.current = false
    loadingOlderConversationRef.current = null
    optimisticOutgoingRef.current = []
  }, [resolvedActiveId])

  const messagesQuery = useQuery({
    queryKey: chatQueryKeys.messages(userId ?? '', resolvedActiveId ?? ''),
    queryFn: () => fetchChatMessages(resolvedActiveId!),
    enabled: Boolean(userId && resolvedActiveId),
  })

  const pinsQuery = useQuery({
    queryKey: chatQueryKeys.pins(userId ?? '', resolvedActiveId ?? ''),
    queryFn: () => fetchChatPins(resolvedActiveId!),
    enabled: Boolean(userId && resolvedActiveId),
  })

  const messageGroups = useMemo(() => {
    const items = mergeMessageDtos([
      ...(messagesQuery.data?.items ?? []),
      ...optimisticOutgoingRef.current,
    ]).filter(item => !resolvedActiveId || item.conversationId === resolvedActiveId)
    return groupMessages(items.map(item => mapMessageDto(item)))
  }, [messagesQuery.data, resolvedActiveId, userId, optimisticTick])

  const liveConversation = activeConversation
    ? { ...activeConversation, messages: messageGroups }
    : null
  const displayedPins = pinsQuery.data?.items ?? []
  const pinsLoading = Boolean(resolvedActiveId && userId && pinsQuery.isPending)
  const messagesReady = !resolvedActiveId
    || !userId
    || messagesQuery.isSuccess
    || messagesQuery.isError

  useEffect(() => {
    if (!userId || !resolvedActiveId || lastSequence <= 0 || !nearBottomRef.current) return
    void updateChatReadState(resolvedActiveId, { lastReadSequence: lastSequence })
      .then(() => {
        queryClient.setQueryData(chatQueryKeys.conversations(userId, classId ?? ''), current => {
          if (!Array.isArray(current)) return current
          return current.map(item =>
            item.conversationId === resolvedActiveId ? { ...item, unreadCount: 0 } : item,
          )
        })
        void queryClient.invalidateQueries({ queryKey: chatQueryKeys.unreadSummary(userId) })
      })
      .catch(() => undefined)
  }, [userId, resolvedActiveId, lastSequence, classId, queryClient])

  const loadOlderMessages = () => {
    if (!userId || !resolvedActiveId || loadingOlderRef.current) return
    const conversationId = resolvedActiveId
    const key = chatQueryKeys.messages(userId, conversationId)
    const current = queryClient.getQueryData<ChatMessageListDto>(key)
    if (!current?.hasMore) return
    let oldestSequence: number | null = null
    for (const item of current.items) {
      const sequence = item.sequence
      if (!Number.isFinite(sequence) || sequence === Number.MAX_SAFE_INTEGER) continue
      if (oldestSequence == null || sequence < oldestSequence) oldestSequence = sequence
    }
    if (oldestSequence == null || oldestSequence <= 0) return
    loadingOlderRef.current = true
    loadingOlderConversationRef.current = conversationId
    setIsLoadingOlder(true)
    void fetchChatMessages(conversationId, { beforeSequence: oldestSequence, limit: 50 })
      .then(page => {
        queryClient.setQueryData<ChatMessageListDto>(key, previous => ({
          items: mergeMessageDtos([...(page.items ?? []), ...(previous?.items ?? [])]),
          hasMore: page.hasMore,
          nextBeforeSequence: page.nextBeforeSequence ?? null,
        }))
      })
      .catch(() => undefined)
      .finally(() => {
        if (!shouldClearOlderLoading(conversationId, loadingOlderConversationRef.current)) return
        loadingOlderRef.current = false
        loadingOlderConversationRef.current = null
        setIsLoadingOlder(false)
      })
  }

  const patchMessages = (conversationId: string, updater: (items: ChatMessageDto[]) => ChatMessageDto[]) => {
    if (!userId) return
    const key = chatQueryKeys.messages(userId, conversationId)
    queryClient.setQueryData<ChatMessageListDto>(key, current => ({
      items: mergeMessageDtos(updater(current?.items ?? [])),
      hasMore: current?.hasMore ?? false,
      nextBeforeSequence: current?.nextBeforeSequence ?? null,
    }))
  }

  const refreshPins = () => {
    if (!userId || !resolvedActiveId) return
    void queryClient.invalidateQueries({ queryKey: chatQueryKeys.pins(userId, resolvedActiveId), refetchType: 'active' })
  }

  const setPinnedFlag = (messageId: string, isPinned: boolean) => {
    if (!resolvedActiveId) return
    patchMessages(resolvedActiveId, items => items.map(item => {
      if (item.messageId !== messageId) return item
      const canManage = Boolean(item.capabilities?.canPin || item.capabilities?.canUnpin)
      return {
        ...item,
        isPinned,
        capabilities: item.capabilities
          ? { ...item.capabilities, canUnpin: canManage && isPinned }
          : item.capabilities,
      }
    }))
  }

  const sendMutation = useMutation({
    mutationFn: async (payload: {
      text: string
      attachmentIds: string[]
      contentParts: ChatContentPartDto[]
      replyToMessageId?: string | null
      replyPreview?: ChatReplyPreviewDto | null
    }) => {
      if (!userId || !resolvedActiveId) throw new Error('Chưa chọn hội thoại.')
      const clientMessageId = pendingClientId.current
      if (!clientMessageId) throw new Error('Thiếu clientMessageId.')
      return sendChatMessage(resolvedActiveId, {
        clientMessageId,
        text: payload.text,
        attachmentIds: payload.attachmentIds,
        contentParts: payload.contentParts,
        replyToMessageId: payload.replyToMessageId,
      })
    },
    onMutate: async payload => {
      if (!userId || !resolvedActiveId) return undefined
      const clientMessageId = crypto.randomUUID()
      pendingClientId.current = clientMessageId
      const key = chatQueryKeys.messages(userId, resolvedActiveId)
      const previous = queryClient.getQueryData<ChatMessageListDto>(key)
      const pending = pendingAttachmentsRef.current.filter(item => item.status === 'ready' && item.attachmentId)
      const optimistic: ChatMessageDto = {
        messageId: clientMessageId,
        conversationId: resolvedActiveId,
        sequence: nextOutgoingSequence(previous?.items ?? [], lastSequence),
        senderUserId: userId,
        senderDisplayName: senderName,
        senderRole: viewer === 'teacher' ? 'Teacher' : 'Student',
        clientMessageId,
        text: payload.text,
        kind: 'User',
        sentAt: new Date().toISOString(),
        attachments: pending.map(toOptimisticAttachmentDto),
        contentParts: payload.contentParts,
        replyPreview: payload.replyPreview ?? null,
        capabilities: { canReply: true, canReact: true, canRecall: true, canDeleteForMe: true, canPin: true, canUnpin: false },
        reactions: [],
        isPinned: false,
      }
      optimisticOutgoingRef.current = [
        ...optimisticOutgoingRef.current.filter(item => item.clientMessageId !== clientMessageId),
        optimistic,
      ]
      setOptimisticTick(value => value + 1)
      queryClient.setQueryData<ChatMessageListDto>(key, current => ({
        items: mergeMessageDtos([...(current?.items ?? previous?.items ?? []), optimistic]),
        hasMore: current?.hasMore ?? previous?.hasMore ?? false,
        nextBeforeSequence: current?.nextBeforeSequence ?? previous?.nextBeforeSequence ?? null,
      }))
      void queryClient.cancelQueries({ queryKey: key })
      return { previous, clientMessageId }
    },
    onError: (error, _payload, context) => {
      if (context?.clientMessageId) {
        optimisticOutgoingRef.current = optimisticOutgoingRef.current.filter(
          item => item.clientMessageId !== context.clientMessageId,
        )
        setOptimisticTick(value => value + 1)
      }
      if (userId && resolvedActiveId && context?.previous) {
        queryClient.setQueryData(chatQueryKeys.messages(userId, resolvedActiveId), context.previous)
      }
      pendingClientId.current = null
      setSendError(getApiErrorMessage(error, 'Không gửi được tin nhắn.'))
    },
    onSuccess: saved => {
      optimisticOutgoingRef.current = optimisticOutgoingRef.current.filter(
        item => item.clientMessageId !== saved.clientMessageId,
      )
      setOptimisticTick(value => value + 1)
      setDraft('')
      setReplyTarget(null)
      setPendingMentions([])
      setSendError(null)
      pendingClientId.current = null
      setPendingAttachments(current => {
        current.forEach(item => {
          if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
        })
        return []
      })
      if (!userId || !resolvedActiveId) return
      const key = chatQueryKeys.messages(userId, resolvedActiveId)
      queryClient.setQueryData<ChatMessageListDto>(key, current => ({
        items: mergeMessageDtos([
          ...(current?.items ?? []).filter(item => item.clientMessageId !== saved.clientMessageId),
          saved,
        ]),
        hasMore: current?.hasMore ?? false,
        nextBeforeSequence: current?.nextBeforeSequence ?? null,
      }))
      void queryClient.invalidateQueries({ queryKey: chatQueryKeys.conversations(userId, classId ?? '') })
      invalidateChatMediaLibrary(queryClient, resolvedActiveId)
    },
  })

  const listError = conversationsQuery.error
    ? getApiErrorMessage(conversationsQuery.error, 'Không tải được hội thoại.')
    : null

  const isUploading = pendingAttachments.some(item => item.status === 'uploading')

  const persistDraft = (conversationId: string | null) => {
    if (!conversationId) return
    draftsRef.current[conversationId] = {
      text: draft,
      reply: replyTarget,
      mentions: pendingMentions,
    }
  }

  const jumpToMessage = (messageId: string) => {
    if (!userId || !resolvedActiveId) return
    const cached = messagesQuery.data?.items.some(item => item.messageId === messageId)
    if (cached) {
      setHighlightMessageId(messageId)
      window.setTimeout(() => setHighlightMessageId(null), 1600)
      return
    }
    void fetchChatMessagesAround(resolvedActiveId, messageId)
      .then(page => {
        patchMessages(resolvedActiveId, items => mergeMessageDtos([...items, ...page.items]))
        setHighlightMessageId(messageId)
        window.setTimeout(() => setHighlightMessageId(null), 1600)
      })
      .catch(() => undefined)
  }

  useEffect(() => {
    if (!requestedMessageId || !requestedConversationId || !resolvedActiveId) return
    if (resolvedActiveId !== requestedConversationId) return
    if (jumpedMessageRef.current === requestedMessageId) return
    jumpedMessageRef.current = requestedMessageId
    jumpToMessage(requestedMessageId)
    onRequestedMessageConsumed?.()
  }, [requestedMessageId, requestedConversationId, resolvedActiveId, messagesQuery.isSuccess])

  const thread: ChatThreadController = {
    viewer,
    search,
    unreadOnly,
    draft,
    subject,
    className: className || 'Chọn lớp',
    conversations,
    filteredConversations,
    activeConversation: liveConversation,
    isMobileThreadOpen,
    infoTab,
    isLoading: extraLoading || conversationsQuery.isLoading,
    errorMessage: extraError ?? listError ?? sendError,
    canSend: Boolean(activeConversation?.canSend),
    isSending: sendMutation.isPending,
    currentUserId: userId ?? '',
    messagesReady,
    setSearch,
    toggleUnreadOnly: () => setUnreadOnly(current => !current),
    setDraft,
    selectConversation: id => {
      persistDraft(resolvedActiveId)
      const stored = draftsRef.current[id]
      setDraft(stored?.text ?? '')
      setReplyTarget(stored?.reply ?? null)
      setPendingMentions(stored?.mentions ?? [])
      setActiveId(id)
      mobileClosedByUserRef.current = false
      setMobileThreadOpen(true)
      const next = conversations.find(item => item.id === id)
      if (next && next.kind !== activeConversation?.kind) setInfoTab('overview')
      setSendError(null)
      nearBottomRef.current = true
      setChatViewNearBottom(true)
      onConversationChange?.(id, true)
    },
    closeThread: () => {
      mobileClosedByUserRef.current = true
      setMobileThreadOpen(false)
    },
    setInfoTab,
    sendDraft: () => {
      const text = draft.trim()
      const ready = pendingAttachments.filter(item => item.status === 'ready' && item.attachmentId)
      if (sendMutation.isPending || isUploading || !activeConversation?.canSend) return
      if (!text && ready.length === 0) return
      const sendingReply = replyTarget
      sendMutation.mutate({
        text,
        attachmentIds: ready.map(item => item.attachmentId!),
        contentParts: buildChatContentParts(text, pendingMentions),
        replyToMessageId: sendingReply?.id,
        replyPreview: sendingReply
          ? {
              status: 'Available',
              messageId: sendingReply.id,
              senderDisplayName: sendingReply.senderName,
              snippet: sendingReply.text || null,
              mediaLabel: sendingReply.audio?.length ? 'Ghi âm' : sendingReply.images?.length ? 'Ảnh' : sendingReply.files?.length ? 'File' : null,
            }
          : null,
      })
      setDraft('')
      setReplyTarget(null)
      setPendingMentions([])
      nearBottomRef.current = true
      setChatViewNearBottom(true)
      if (resolvedActiveId) {
        draftsRef.current[resolvedActiveId] = { text: '', reply: null, mentions: [] }
      }
    },
    pendingAttachments,
    attachFiles: files => {
      if (!resolvedActiveId || !activeConversation?.canSend) return
      const remainingSlots = MAX_CHAT_FILES - pendingAttachments.length
      if (remainingSlots <= 0) {
        void message.warning('Mỗi tin tối đa 5 tệp.')
        return
      }
      const currentTotal = pendingAttachments.reduce((sum, item) => sum + item.file.size, 0)
      const accepted: File[] = []
      let nextTotal = currentTotal
      for (const file of files.slice(0, remainingSlots)) {
        if (nextTotal + file.size > MAX_CHAT_TOTAL_BYTES) {
          void message.warning('Tổng dung lượng tệp không quá 40 MB.')
          break
        }
        accepted.push(file)
        nextTotal += file.size
      }
      if (accepted.length === 0) return
      const created = accepted.map(file => ({
        localId: crypto.randomUUID(),
        file,
        name: file.name,
        size: formatChatFileSize(file.size),
        progress: 0,
        status: 'uploading' as const,
        previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
        mediaKind: file.type.startsWith('audio/') || file.type.includes('webm') ? 'Audio' as const : undefined,
      }))
      setPendingAttachments(current => [...current, ...created])
      created.forEach(item => {
        void uploadChatAttachment(resolvedActiveId, item.file, percent => {
          setPendingAttachments(current => current.map(entry =>
            entry.localId === item.localId ? { ...entry, progress: percent } : entry,
          ))
        }).then(uploaded => {
          setPendingAttachments(current => current.map(entry =>
            entry.localId === item.localId
              ? {
                  ...entry,
                  status: 'ready',
                  progress: 100,
                  attachmentId: uploaded.attachmentId,
                  mediaKind: uploaded.mediaKind === 'Image' || uploaded.mediaKind === 'Archive' || uploaded.mediaKind === 'Audio'
                    ? uploaded.mediaKind
                    : 'Document',
                }
              : entry,
          ))
        }).catch(error => {
          setPendingAttachments(current => current.map(entry =>
            entry.localId === item.localId
              ? {
                  ...entry,
                  status: 'error',
                  error: getApiErrorMessage(error, 'Không tải được tệp.'),
                }
              : entry,
          ))
        })
      })
    },
    removePendingAttachment: localId => {
      setPendingAttachments(current => {
        const target = current.find(item => item.localId === localId)
        if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl)
        return current.filter(item => item.localId !== localId)
      })
    },
    insertEmoji: emoji => setDraft(current => `${current}${emoji}`),
    replyTarget,
    setReplyTarget,
    pendingMentions,
    setPendingMentions,
    conversationId: resolvedActiveId,
    highlightMessageId,
    loadOlderMessages,
    hasMoreOlder: messagesQuery.data?.hasMore === true,
    isLoadingOlder,
    jumpToMessage,
    recallMessage: messageId => {
      if (!resolvedActiveId) return
      const previous = userId
        ? queryClient.getQueryData<ChatMessageListDto>(chatQueryKeys.messages(userId, resolvedActiveId))
        : undefined
      patchMessages(resolvedActiveId, items => items.map(item =>
        item.messageId === messageId
          ? { ...item, isRetracted: true, isPinned: false, text: null, attachments: [], reactions: [], contentParts: [] }
          : item,
      ))
      void recallChatMessage(resolvedActiveId, messageId)
        .then(() => {
          refreshPins()
          invalidateChatMediaLibrary(queryClient, resolvedActiveId)
        })
        .catch(error => {
          if (userId && previous) {
            queryClient.setQueryData(chatQueryKeys.messages(userId, resolvedActiveId), previous)
          }
          void message.error(getApiErrorMessage(error, 'Không thu hồi được tin nhắn.'))
        })
    },
    hideMessage: messageId => {
      if (!resolvedActiveId) return
      const previous = userId
        ? queryClient.getQueryData<ChatMessageListDto>(chatQueryKeys.messages(userId, resolvedActiveId))
        : undefined
      patchMessages(resolvedActiveId, items => items.filter(item => item.messageId !== messageId))
      void hideChatMessageForMe(resolvedActiveId, messageId)
        .then(() => refreshPins())
        .catch(error => {
          if (userId && previous) {
            queryClient.setQueryData(chatQueryKeys.messages(userId, resolvedActiveId), previous)
          }
          void message.error(getApiErrorMessage(error, 'Không xóa được tin nhắn.'))
        })
    },
    toggleReaction: (messageId, emojiCode, mine) => {
      if (!resolvedActiveId || !userId) return
      const previous = queryClient.getQueryData<ChatMessageListDto>(chatQueryKeys.messages(userId, resolvedActiveId))
      patchMessages(resolvedActiveId, items => items.map(item => {
        if (item.messageId !== messageId) return item
        const current = [...(item.reactions ?? [])]
        const withoutMine = current.map(entry =>
          entry.mine ? { ...entry, count: entry.count - 1, mine: false } : entry,
        ).filter(entry => entry.count > 0)
        if (mine) {
          return { ...item, reactions: withoutMine }
        }
        const existing = withoutMine.find(entry => entry.emojiCode === emojiCode)
        const next = existing
          ? withoutMine.map(entry => entry.emojiCode === emojiCode ? { ...entry, count: entry.count + 1, mine: true } : entry)
          : [...withoutMine, { emojiCode, count: 1, mine: true }]
        return { ...item, reactions: next }
      }))
      const request = mine
        ? clearChatReaction(resolvedActiveId, messageId)
        : setChatReaction(resolvedActiveId, messageId, emojiCode)
      void request.catch(error => {
        if (previous) queryClient.setQueryData(chatQueryKeys.messages(userId, resolvedActiveId), previous)
        void message.error(getApiErrorMessage(error, 'Không bày tỏ cảm xúc được.'))
      })
    },
    pinMessage: messageId => {
      if (!resolvedActiveId) return
      void pinChatMessage(resolvedActiveId, messageId)
        .then(saved => {
          setPinnedFlag(saved.messageId ?? messageId, true)
          refreshPins()
        })
        .catch(error => {
          if (isPinLimitError(error)) {
            void message.warning(PIN_LIMIT_MESSAGE)
            return
          }
          void message.error(getApiErrorMessage(error, 'Không ghim được tin nhắn.'))
        })
    },
    unpinPin: pinId => {
      if (!resolvedActiveId) return
      const target = pinsQuery.data?.items.find(item => item.pinId === pinId)
      void unpinChatMessage(resolvedActiveId, pinId)
        .then(() => {
          if (target?.messageId) setPinnedFlag(target.messageId, false)
          refreshPins()
        })
        .catch(error => {
          void message.error(getApiErrorMessage(error, 'Không bỏ ghim được tin nhắn.'))
        })
    },
    unpinMessage: messageId => {
      const pin = pinsQuery.data?.items.find(item => item.messageId === messageId)
      if (!pin || !resolvedActiveId) return
      void unpinChatMessage(resolvedActiveId, pin.pinId)
        .then(() => {
          setPinnedFlag(messageId, false)
          refreshPins()
        })
        .catch(error => {
          void message.error(getApiErrorMessage(error, 'Không bỏ ghim được tin nhắn.'))
        })
    },
    pins: displayedPins,
    pinsLoading,
    pinsExpanded,
    togglePinsExpanded: () => setPinsExpanded(current => !current),
    recordingError: null,
    doNotDisturb: Boolean(preferencesQuery.data?.doNotDisturb),
    toggleDoNotDisturb: () => {
      if (!userId) return
      const next = {
        soundEnabled: false,
        doNotDisturb: !preferencesQuery.data?.doNotDisturb,
      }
      void updateChatPreferences(next)
        .then(saved => {
          queryClient.setQueryData(chatQueryKeys.preferences(userId), saved)
        })
        .catch(error => {
          void message.error(getApiErrorMessage(error, 'Không cập nhật được chế độ không làm phiền.'))
        })
    },
    setNearBottom: value => {
      const wasNearBottom = nearBottomRef.current
      nearBottomRef.current = value
      setChatViewNearBottom(value)
      if (!value || wasNearBottom) return
      if (!userId || !resolvedActiveId || lastSequence <= 0) return
      void updateChatReadState(resolvedActiveId, { lastReadSequence: lastSequence })
        .then(() => {
          queryClient.setQueryData(chatQueryKeys.conversations(userId, classId ?? ''), current => {
            if (!Array.isArray(current)) return current
            return current.map(item =>
              item.conversationId === resolvedActiveId ? { ...item, unreadCount: 0 } : item,
            )
          })
          void queryClient.invalidateQueries({ queryKey: chatQueryKeys.unreadSummary(userId) })
        })
        .catch(() => undefined)
    },
    retry: () => {
      void conversationsQuery.refetch()
      void messagesQuery.refetch()
      void pinsQuery.refetch()
      onRetry?.()
    },
  }

  return { thread }
}

function nextOutgoingSequence(items: ChatMessageDto[], lastSequence: number) {
  const loaded = items.reduce((max, item) => {
    if (item.clientMessageId && item.messageId === item.clientMessageId) return max
    return Math.max(max, item.sequence ?? 0)
  }, 0)
  return Math.max(loaded, lastSequence, 0) + 1
}

function toOptimisticAttachmentDto(item: ChatPendingAttachment): ChatAttachmentDto {
  const mediaKind = item.mediaKind ?? (item.file.type.startsWith('image/') ? 'Image' : item.file.type.startsWith('audio/') ? 'Audio' : 'Document')
  return {
    attachmentId: item.attachmentId ?? item.localId,
    conversationId: '',
    messageId: null,
    originalFileName: item.name,
    mediaKind,
    contentType: item.file.type || 'application/octet-stream',
    sizeBytes: item.file.size,
    width: null,
    height: null,
    status: 'Ready',
  }
}

function isPinLimitError(error: unknown) {
  if (!axios.isAxiosError<{ code?: string }>(error)) return false
  return error.response?.status === 409 || error.response?.data?.code === 'Chat.PinLimitReached'
}
