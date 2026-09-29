import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { message as antdMessage } from 'antd'
import type { ChatConversation, ChatMessage, ChatPendingAttachment, ChatPendingMention, ChatPinnedMessage, ChatViewer } from '../../types/chat.types'
import { ChatPersonAvatar } from '../ChatPersonAvatar'
import { ChatComposer } from './ChatComposer'
import { ChatImageViewer, type ChatGalleryImage } from './ChatImageViewer'
import { ChatBackIcon, ChatDndIcon, ChatJumpLatestIcon } from './ChatIcons'
import { ChatPinBar } from './ChatPinBar'
import { MessageBubble } from './MessageBubble'

const JUMP_TO_LATEST_AFTER = 10
const DND_LABEL = 'Không làm phiền: tắt thông báo góc màn hình trên mọi cuộc trò chuyện. Số đỏ trên danh sách vẫn hiện.'

function countMessagesBelow(body: HTMLElement) {
  const fold = body.getBoundingClientRect().bottom
  let count = 0
  body.querySelectorAll('[data-message-id]').forEach(node => {
    if (node.getBoundingClientRect().top >= fold - 8) count += 1
  })
  return count
}

function collectGalleryImages(conversation: ChatConversation): ChatGalleryImage[] {
  const items: ChatGalleryImage[] = []
  for (const group of conversation.messages) {
    for (const message of group.items) {
      for (const image of message.images ?? []) {
        if (!image.attachmentId) continue
        items.push({
          attachmentId: image.attachmentId,
          name: image.name,
          senderName: message.senderName,
          time: message.time,
          date: group.date,
          previewUrl: image.previewUrl,
        })
      }
    }
  }
  return items
}

function scrollThreadToLatest(body: HTMLDivElement) {
  body.scrollTop = body.scrollHeight
}

function isThreadAtBottom(body: HTMLDivElement) {
  return body.scrollHeight - body.scrollTop - body.clientHeight < 4
}

function shouldShowJumpToLatest(body: HTMLElement, nearBottom: boolean) {
  return !nearBottom && countMessagesBelow(body) >= JUMP_TO_LATEST_AFTER
}

interface ChatThreadProps {
  conversation: ChatConversation | null
  viewer: ChatViewer
  currentUserId: string
  draft: string
  canSend: boolean
  isSending: boolean
  showBack: boolean
  onBack: () => void
  onDraftChange: (value: string) => void
  onSend: () => void
  pendingAttachments: ChatPendingAttachment[]
  onPickFiles: (files: File[]) => void
  onRemovePending: (localId: string) => void
  pendingMentions: ChatPendingMention[]
  onMentionsChange: (mentions: ChatPendingMention[]) => void
  replyTarget: ChatMessage | null
  onClearReply: () => void
  onInsertEmoji: (emoji: string) => void
  highlightMessageId: string | null
  onReply: (message: ChatMessage) => void
  onRecall: (messageId: string) => void
  onHide: (messageId: string) => void
  onToggleReaction: (messageId: string, emojiCode: string, mine: boolean) => void
  onJumpQuote: (messageId: string) => void
  pins: ChatPinnedMessage[]
  pinsLoading?: boolean
  pinsExpanded: boolean
  onTogglePinsExpanded: () => void
  onPin: (messageId: string) => void
  onUnpinPin: (pinId: string) => void
  onUnpinMessage: (messageId: string) => void
  hasMoreOlder?: boolean
  isLoadingOlder?: boolean
  onLoadOlder?: () => void
  onNearBottomChange?: (nearBottom: boolean) => void
  doNotDisturb?: boolean
  onToggleDoNotDisturb?: () => void
  messagesReady?: boolean
}

export function ChatThread({
  conversation,
  viewer,
  currentUserId,
  draft,
  canSend,
  isSending,
  showBack,
  onBack,
  onDraftChange,
  onSend,
  pendingAttachments,
  onPickFiles,
  onRemovePending,
  pendingMentions,
  onMentionsChange,
  replyTarget,
  onClearReply,
  onInsertEmoji,
  highlightMessageId,
  onReply,
  onRecall,
  onHide,
  onToggleReaction,
  onJumpQuote,
  pins,
  pinsLoading = false,
  pinsExpanded,
  onTogglePinsExpanded,
  onPin,
  onUnpinPin,
  onUnpinMessage,
  hasMoreOlder = false,
  isLoadingOlder = false,
  onLoadOlder,
  onNearBottomChange,
  doNotDisturb = false,
  onToggleDoNotDisturb,
  messagesReady = true,
}: ChatThreadProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const pinnedToBottomRef = useRef(true)
  const suppressLoadOlderRef = useRef(false)
  const prevLastKeyRef = useRef('')
  const prevCountRef = useRef(0)
  const prevConversationIdRef = useRef<string | null>(null)
  const pendingRestoreRef = useRef<{ height: number; top: number } | null>(null)
  const reportedNearBottomRef = useRef(true)
  const lastMessage = conversation?.messages.at(-1)?.items.at(-1)
  const messageCount = conversation?.messages.reduce((count, group) => count + group.items.length, 0) ?? 0
  const lastMessageKey = `${conversation?.id ?? ''}:${lastMessage?.id ?? ''}:${lastMessage?.sequence ?? ''}`
  const [activeAttachmentId, setActiveAttachmentId] = useState<string | null>(null)
  const [showJumpToLatest, setShowJumpToLatest] = useState(false)
  const [unseenCount, setUnseenCount] = useState(0)
  const galleryImages = useMemo(
    () => (conversation ? collectGalleryImages(conversation) : []),
    [conversation],
  )

  useEffect(() => {
    setActiveAttachmentId(null)
    pinnedToBottomRef.current = true
    setShowJumpToLatest(false)
    setUnseenCount(0)
    pendingRestoreRef.current = null
    reportedNearBottomRef.current = true
    suppressLoadOlderRef.current = true
  }, [conversation?.id])

  useEffect(() => {
    if (!highlightMessageId) return
    const target = bodyRef.current?.querySelector(`[data-message-id="${CSS.escape(highlightMessageId)}"]`)
    target?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [highlightMessageId, messageCount])

  useLayoutEffect(() => {
    const body = bodyRef.current
    if (!body || highlightMessageId) return

    const conversationChanged = prevConversationIdRef.current !== (conversation?.id ?? null)
    const lastChanged = prevLastKeyRef.current !== lastMessageKey
    const previousCount = prevCountRef.current
    const countIncreased = messageCount > previousCount
    const prepended = !conversationChanged && Boolean(prevLastKeyRef.current) && !lastChanged && countIncreased

    if (conversationChanged) {
      prevConversationIdRef.current = conversation?.id ?? null
      pinnedToBottomRef.current = true
      pendingRestoreRef.current = null
      suppressLoadOlderRef.current = true
    }
    prevLastKeyRef.current = lastMessageKey
    prevCountRef.current = messageCount

    if (prepended) {
      const snapshot = pendingRestoreRef.current
      if (snapshot) {
        body.scrollTop = snapshot.top + (body.scrollHeight - snapshot.height)
        pendingRestoreRef.current = null
      }
      return
    }

    if (conversationChanged) pinnedToBottomRef.current = true
    if (lastChanged && lastMessage?.senderUserId && lastMessage.senderUserId === currentUserId) {
      pinnedToBottomRef.current = true
    }
    if (!messagesReady && !lastChanged && !conversationChanged) return

    if (!pinnedToBottomRef.current) {
      if (lastChanged) {
        setUnseenCount(current => current + Math.max(1, messageCount - previousCount))
      }
      setShowJumpToLatest(shouldShowJumpToLatest(body, false))
      return
    }

    const scrollNow = () => {
      if (body.clientHeight === 0) return false
      scrollThreadToLatest(body)
      suppressLoadOlderRef.current = false
      return true
    }

    scrollNow()

    const content = contentRef.current
    const observer = new ResizeObserver(() => {
      if (!pinnedToBottomRef.current) return
      if (!scrollNow()) return
      if (!isThreadAtBottom(body)) scrollThreadToLatest(body)
    })
    observer.observe(content ?? body)
    return () => observer.disconnect()
  }, [conversation?.id, lastMessageKey, messageCount, showBack, canSend, highlightMessageId, messagesReady, lastMessage?.senderUserId, currentUserId])

  useLayoutEffect(() => {
    if (isLoadingOlder) return
    if (pendingRestoreRef.current && messageCount === prevCountRef.current) {
      pendingRestoreRef.current = null
    }
  }, [isLoadingOlder, messageCount])

  const jumpToLatest = () => {
    pinnedToBottomRef.current = true
    suppressLoadOlderRef.current = false
    setShowJumpToLatest(false)
    setUnseenCount(0)
    if (!reportedNearBottomRef.current) {
      reportedNearBottomRef.current = true
      onNearBottomChange?.(true)
    }
    const body = bodyRef.current
    if (body) scrollThreadToLatest(body)
  }

  const onBodyScroll = () => {
    const body = bodyRef.current
    if (!body) return
    const nearBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 96
    pinnedToBottomRef.current = nearBottom
    if (nearBottom) {
      setShowJumpToLatest(false)
      setUnseenCount(0)
    } else {
      setShowJumpToLatest(shouldShowJumpToLatest(body, false))
    }
    if (reportedNearBottomRef.current !== nearBottom) {
      reportedNearBottomRef.current = nearBottom
      onNearBottomChange?.(nearBottom)
    }
    if (suppressLoadOlderRef.current || !messagesReady || messageCount === 0) return
    if (body.scrollTop < 80 && hasMoreOlder && !isLoadingOlder && onLoadOlder) {
      pendingRestoreRef.current = { height: body.scrollHeight, top: body.scrollTop }
      onLoadOlder()
    }
  }

  if (!conversation) {
    return (
      <section className={`chat-chat-panel${showBack ? '' : ' chat-mobile-hide'}`}>
        <p className="chat-empty">Chọn một hội thoại để bắt đầu trao đổi.</p>
      </section>
    )
  }

  const memberMeta = conversation.kind === 'class'
    ? `${conversation.memberCount ?? 0} thành viên`
    : null

  return (
    <section className={`chat-chat-panel${showBack ? '' : ' chat-mobile-hide'}`}>
      <header className="chat-chat-head">
        <button type="button" className="chat-chat-back" onClick={onBack} aria-label="Quay lại danh sách">
          <ChatBackIcon />
        </button>
        <ChatPersonAvatar
          className="chat-chat-head-avatar"
          name={conversation.name}
          seed={conversation.id}
          src={conversation.kind === 'direct' ? conversation.peerAvatarUrl : null}
        />
        <div className="chat-chat-head-info">
          <b>{conversation.name}</b>
          {memberMeta ? <div className="chat-chat-head-meta">{memberMeta}</div> : null}
        </div>
        <div className="chat-chat-actions">
          {onToggleDoNotDisturb ? (
            <button
              type="button"
              className={`chat-icon-btn${doNotDisturb ? ' is-on' : ''}`}
              title={DND_LABEL}
              aria-label={DND_LABEL}
              aria-pressed={doNotDisturb}
              onClick={() => {
                onToggleDoNotDisturb()
                void antdMessage.info(
                  doNotDisturb
                    ? 'Đã tắt không làm phiền'
                    : 'Đã bật không làm phiền — không hiện thông báo góc màn hình',
                )
              }}
            >
              <ChatDndIcon />
            </button>
          ) : null}
        </div>
      </header>
      <ChatPinBar
        pins={pins}
        loading={pinsLoading}
        expanded={pinsExpanded}
        onToggleExpanded={onTogglePinsExpanded}
        onJump={onJumpQuote}
        onUnpin={onUnpinPin}
      />
      <div className="chat-chat-body" ref={bodyRef} onScroll={onBodyScroll}>
        <div ref={contentRef}>
        {isLoadingOlder ? <p className="chat-load-older">Đang tải…</p> : null}
        {conversation.messages.length === 0
          ? (messagesReady ? <p className="chat-empty">Chưa có tin nhắn.</p> : null)
          : conversation.messages.map(group => (
          <div key={group.date}>
            <div className="chat-date-divider">{group.date}</div>
            {group.items.map(item => (
              <MessageBubble
                key={item.id}
                message={item}
                viewer={viewer}
                currentUserId={currentUserId}
                showSender={conversation.kind === 'class'}
                highlighted={highlightMessageId === item.id}
                onOpenImage={setActiveAttachmentId}
                onReply={onReply}
                onRecall={onRecall}
                onHide={onHide}
                onToggleReaction={onToggleReaction}
                onJumpQuote={onJumpQuote}
                onPin={onPin}
                onUnpin={onUnpinMessage}
              />
            ))}
          </div>
        ))}
        <div ref={sentinelRef} aria-hidden="true" />
        </div>
      </div>
      <div className="chat-compose-dock">
        {showJumpToLatest ? (
          <button
            type="button"
            className="chat-jump-latest"
            title="Xuống tin nhắn mới nhất"
            aria-label={unseenCount > 0 ? `Xuống tin nhắn mới nhất, ${unseenCount} tin mới` : 'Xuống tin nhắn mới nhất'}
            onClick={jumpToLatest}
          >
            <ChatJumpLatestIcon />
            {unseenCount > 0 ? <span className="chat-jump-latest-badge">{unseenCount > 99 ? '99+' : unseenCount}</span> : null}
          </button>
        ) : null}
        <ChatComposer
          conversationId={conversation.id}
          mentionAllEnabled={conversation.kind === 'class'}
          value={draft}
          onChange={onDraftChange}
          onSend={onSend}
          onPickFiles={onPickFiles}
          onRemovePending={onRemovePending}
          pendingAttachments={pendingAttachments}
          pendingMentions={pendingMentions}
          onMentionsChange={onMentionsChange}
          replyTarget={replyTarget}
          onClearReply={onClearReply}
          onInsertEmoji={onInsertEmoji}
          disabled={!canSend}
          sending={isSending}
        />
      </div>
      {activeAttachmentId ? (
        <ChatImageViewer
          title={conversation.name}
          images={galleryImages}
          activeAttachmentId={activeAttachmentId}
          onActiveChange={setActiveAttachmentId}
          onClose={() => setActiveAttachmentId(null)}
        />
      ) : null}
    </section>
  )
}
