import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { message } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import {
  clearChatReaction,
  fetchChatMessages,
  fetchChatMessagesAround,
  fetchClassConversations,
  hideChatMessageForMe,
  pinChatMessage,
  fetchChatPins,
  recallChatMessage,
  sendChatMessage,
  setChatReaction,
  unpinChatMessage,
  updateChatReadState,
  uploadChatAttachment,
} from '../api/chat.api'
import { formatChatFileSize, groupMessages, mapConversationDto, mapMessageDto, mergeMessageDtos } from '../services/chatMapper'
import type { ChatAttachmentDto, ChatContentPartDto, ChatMessageDto, ChatMessageListDto } from '../types/chat.api'
import type {
  ChatInfoTab,
  ChatMessage,
  ChatPendingAttachment,
  ChatPendingMention,
  ChatThreadController,
  ChatViewer,
} from '../types/chat.types'
import { buildChatContentParts, filterConversations, pickLatestConversation, sortConversations } from '../utils/chat.utils'
import { chatQueryKeys } from './chatQueryKeys'

const MAX_CHAT_FILES = 5
const MAX_CHAT_TOTAL_BYTES = 40 * 1024 * 1024
const PIN_LIMIT_MESSAGE = 'Chỉ được ghim tối đa 3 tin nhắn. Hãy bỏ ghim một tin trước.'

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
}: UseClassChatOptions) {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(null)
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
  const [isLoadingOlder, setIsLoadingOlder] = useState(false)
  pendingAttachmentsRef.current = pendingAttachments

  useEffect(() => {
    setActiveId(null)
    setMobileThreadOpen(false)
    setSearch('')
    setUnreadOnly(false)
    setDraft('')
    setReplyTarget(null)
    setPendingMentions([])
    setInfoTab('overview')
    setSendError(null)
    draftsRef.current = {}
  }, [classId])

  const conversationsQuery = useQuery({
    queryKey: chatQueryKeys.conversations(userId ?? '', classId ?? ''),
    queryFn: () => fetchClassConversations(classId!),
    enabled: Boolean(userId && classId),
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
    ?? pickLatestConversation(conversations)
  const resolvedActiveId = activeConversation?.id ?? null
  const lastSequence = activeConversation?.lastSequence ?? 0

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
    const items = mergeMessageDtos(messagesQuery.data?.items ?? []).map(item => mapMessageDto(item))
    return groupMessages(items)
  }, [messagesQuery.data, userId])

  const threadConversation = activeConversation
    ? { ...activeConversation, messages: messageGroups }
    : null

  useEffect(() => {
    if (!userId || !resolvedActiveId || lastSequence <= 0) return
    void updateChatReadState(resolvedActiveId, { lastReadSequence: lastSequence })
      .then(() => {
        queryClient.setQueryData(chatQueryKeys.conversations(userId, classId ?? ''), current => {
          if (!Array.isArray(current)) return current
          return current.map(item =>
            item.conversationId === resolvedActiveId ? { ...item, unreadCount: 0 } : item,
          )
        })
      })
      .catch(() => undefined)
  }, [userId, resolvedActiveId, lastSequence, classId, queryClient])

  const loadOlderMessages = () => {
    if (!userId || !resolvedActiveId || loadingOlderRef.current) return
    const key = chatQueryKeys.messages(userId, resolvedActiveId)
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
    setIsLoadingOlder(true)
    void fetchChatMessages(resolvedActiveId, { beforeSequence: oldestSequence, limit: 50 })
      .then(page => {
        queryClient.setQueryData<ChatMessageListDto>(key, previous => ({
          items: mergeMessageDtos([...(page.items ?? []), ...(previous?.items ?? [])]),
          hasMore: page.hasMore,
          nextBeforeSequence: page.nextBeforeSequence ?? null,
        }))
      })
      .catch(() => undefined)
      .finally(() => {
        loadingOlderRef.current = false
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
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<ChatMessageListDto>(key)
      const pending = pendingAttachmentsRef.current.filter(item => item.status === 'ready' && item.attachmentId)
      queryClient.setQueryData<ChatMessageListDto>(key, current => ({
        items: mergeMessageDtos([
          ...(current?.items ?? previous?.items ?? []),
          {
            messageId: clientMessageId,
            conversationId: resolvedActiveId,
            sequence: Number.MAX_SAFE_INTEGER,
            senderUserId: userId,
            senderDisplayName: senderName,
            senderRole: viewer === 'teacher' ? 'Teacher' : 'Student',
            clientMessageId,
            text: payload.text,
            kind: 'User',
            sentAt: new Date().toISOString(),
            attachments: pending.map(toOptimisticAttachmentDto),
            contentParts: payload.contentParts,
            replyPreview: replyTarget
              ? {
                  status: 'Available',
                  messageId: replyTarget.id,
                  senderDisplayName: replyTarget.senderName,
                  snippet: replyTarget.text || null,
                  mediaLabel: replyTarget.audio?.length ? 'Ghi âm' : replyTarget.images?.length ? 'Ảnh' : replyTarget.files?.length ? 'File' : null,
                }
              : null,
            capabilities: { canReply: true, canReact: true, canRecall: true, canDeleteForMe: true, canPin: true, canUnpin: false },
            reactions: [],
            isPinned: false,
          },
        ]),
        hasMore: current?.hasMore ?? previous?.hasMore ?? false,
        nextBeforeSequence: current?.nextBeforeSequence ?? previous?.nextBeforeSequence ?? null,
      }))
      return { previous }
    },
    onError: (error, _payload, context) => {
      if (userId && resolvedActiveId && context?.previous) {
        queryClient.setQueryData(chatQueryKeys.messages(userId, resolvedActiveId), context.previous)
      }
      pendingClientId.current = null
      setSendError(getApiErrorMessage(error, 'Không gửi được tin nhắn.'))
    },
    onSuccess: saved => {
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

  const thread: ChatThreadController = {
    viewer,
    search,
    unreadOnly,
    draft,
    subject,
    className: className || 'Chọn lớp',
    conversations,
    filteredConversations,
    activeConversation: threadConversation,
    isMobileThreadOpen,
    infoTab,
    isLoading: extraLoading || conversationsQuery.isLoading || messagesQuery.isLoading,
    errorMessage: extraError ?? listError ?? sendError,
    canSend: Boolean(activeConversation?.canSend),
    isSending: sendMutation.isPending,
    currentUserId: userId ?? '',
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
      setMobileThreadOpen(true)
      setInfoTab('overview')
      setSendError(null)
    },
    closeThread: () => setMobileThreadOpen(false),
    setInfoTab,
    sendDraft: () => {
      const text = draft.trim()
      const ready = pendingAttachments.filter(item => item.status === 'ready' && item.attachmentId)
      if (sendMutation.isPending || isUploading || !activeConversation?.canSend) return
      if (!text && ready.length === 0) return
      const replyToMessageId = replyTarget?.id
      sendMutation.mutate({
        text,
        attachmentIds: ready.map(item => item.attachmentId!),
        contentParts: buildChatContentParts(text, pendingMentions),
        replyToMessageId,
      })
      setReplyTarget(null)
      if (resolvedActiveId) {
        const stored = draftsRef.current[resolvedActiveId]
        draftsRef.current[resolvedActiveId] = {
          text: stored?.text ?? draft,
          reply: null,
          mentions: stored?.mentions ?? pendingMentions,
        }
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
    jumpToMessage: messageId => {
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
    },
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
        .then(() => refreshPins())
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
    pins: pinsQuery.data?.items ?? [],
    pinsExpanded,
    togglePinsExpanded: () => setPinsExpanded(current => !current),
    recordingError: null,
    retry: () => {
      void conversationsQuery.refetch()
      void messagesQuery.refetch()
      void pinsQuery.refetch()
      onRetry?.()
    },
  }

  return { thread }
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
