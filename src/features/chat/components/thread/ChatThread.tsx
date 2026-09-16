import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ChatConversation, ChatMessage, ChatPendingAttachment, ChatPendingMention, ChatPinnedMessage, ChatViewer } from '../../types/chat.types'
import { chatAvatarColor, chatInitials } from '../../utils/chat.utils'
import { ChatComposer } from './ChatComposer'
import { ChatImageViewer, type ChatGalleryImage } from './ChatImageViewer'
import { ChatBackIcon, ChatMoreIcon } from './ChatIcons'
import { ChatPinBar } from './ChatPinBar'
import { MessageBubble } from './MessageBubble'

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

function scrollThreadToLatest(body: HTMLDivElement, sentinel: HTMLDivElement | null) {
  body.scrollTop = body.scrollHeight
  sentinel?.scrollIntoView({ block: 'end', inline: 'nearest' })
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
  conversationId: string | null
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
  pinsExpanded: boolean
  onTogglePinsExpanded: () => void
  onPin: (messageId: string) => void
  onUnpinPin: (pinId: string) => void
  onUnpinMessage: (messageId: string) => void
  hasMoreOlder?: boolean
  isLoadingOlder?: boolean
  onLoadOlder?: () => void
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
  conversationId,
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
  pinsExpanded,
  onTogglePinsExpanded,
  onPin,
  onUnpinPin,
  onUnpinMessage,
  hasMoreOlder = false,
  isLoadingOlder = false,
  onLoadOlder,
}: ChatThreadProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const pinnedToBottomRef = useRef(true)
  const prevLastKeyRef = useRef('')
  const prevCountRef = useRef(0)
  const prevConversationIdRef = useRef<string | null>(null)
  const pendingRestoreRef = useRef<{ height: number; top: number } | null>(null)
  const lastMessage = conversation?.messages.at(-1)?.items.at(-1)
  const messageCount = conversation?.messages.reduce((count, group) => count + group.items.length, 0) ?? 0
  const lastMessageKey = `${conversation?.id ?? ''}:${lastMessage?.id ?? ''}:${lastMessage?.sequence ?? ''}`
  const [activeAttachmentId, setActiveAttachmentId] = useState<string | null>(null)
  const [hasNewBelow, setHasNewBelow] = useState(false)
  const galleryImages = useMemo(
    () => (conversation ? collectGalleryImages(conversation) : []),
    [conversation],
  )

  useEffect(() => {
    setActiveAttachmentId(null)
    pinnedToBottomRef.current = true
    setHasNewBelow(false)
    pendingRestoreRef.current = null
  }, [conversation?.id])

  useEffect(() => {
    if (!highlightMessageId) return
    const target = bodyRef.current?.querySelector(`[data-message-id="${CSS.escape(highlightMessageId)}"]`)
    target?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [highlightMessageId, messageCount])

  useLayoutEffect(() => {
    const body = bodyRef.current
    const sentinel = sentinelRef.current
    if (!body || highlightMessageId) return

    const conversationChanged = prevConversationIdRef.current !== (conversation?.id ?? null)
    if (conversationChanged) {
      prevConversationIdRef.current = conversation?.id ?? null
      prevLastKeyRef.current = lastMessageKey
      prevCountRef.current = messageCount
      pinnedToBottomRef.current = true
      pendingRestoreRef.current = null
    }

    const lastChanged = prevLastKeyRef.current !== lastMessageKey
    const countIncreased = messageCount > prevCountRef.current
    const prepended = !conversationChanged && Boolean(prevLastKeyRef.current) && !lastChanged && countIncreased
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

    if (!pinnedToBottomRef.current) {
      if (lastChanged) setHasNewBelow(true)
      return
    }

    let frame = 0
    const scrollNow = () => {
      if (body.clientHeight === 0) return false
      scrollThreadToLatest(body, sentinel)
      return true
    }
    const scrollAfterLayout = () => {
      if (!scrollNow()) return false
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        scrollNow()
      })
      return true
    }

    if (scrollAfterLayout()) {
      return () => cancelAnimationFrame(frame)
    }

    const observer = new ResizeObserver(() => {
      if (scrollAfterLayout()) observer.disconnect()
    })
    observer.observe(body)
    const panel = body.parentElement
    if (panel) observer.observe(panel)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [conversation?.id, lastMessageKey, messageCount, showBack, canSend, highlightMessageId])

  useLayoutEffect(() => {
    if (isLoadingOlder) return
    if (pendingRestoreRef.current && messageCount === prevCountRef.current) {
      pendingRestoreRef.current = null
    }
  }, [isLoadingOlder, messageCount])

  const onBodyScroll = () => {
    const body = bodyRef.current
    if (!body) return
    const nearBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 96
    pinnedToBottomRef.current = nearBottom
    if (nearBottom) setHasNewBelow(false)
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
        <span className="chat-chat-head-avatar" style={{ background: chatAvatarColor(conversation.id) }}>
          {chatInitials(conversation.name)}
        </span>
        <div className="chat-chat-head-info">
          <b>{conversation.name}</b>
          {memberMeta ? <div className="chat-chat-head-meta">{memberMeta}</div> : null}
        </div>
        <div className="chat-chat-actions">
          <button type="button" className="chat-icon-btn" title="Thêm" aria-label="Thêm">
            <ChatMoreIcon />
          </button>
        </div>
      </header>
      <ChatPinBar
        pins={pins}
        expanded={pinsExpanded}
        onToggleExpanded={onTogglePinsExpanded}
        onJump={onJumpQuote}
        onUnpin={onUnpinPin}
      />
      <div className="chat-chat-body" ref={bodyRef} onScroll={onBodyScroll}>
        {isLoadingOlder ? <p className="chat-load-older">Đang tải…</p> : null}
        {conversation.messages.length === 0 ? <p className="chat-empty">Chưa có tin nhắn.</p> : conversation.messages.map(group => (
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
      {hasNewBelow ? (
        <button
          type="button"
          className="chat-new-messages"
          onClick={() => {
            pinnedToBottomRef.current = true
            setHasNewBelow(false)
            const body = bodyRef.current
            if (body) scrollThreadToLatest(body, sentinelRef.current)
          }}
        >
          Có tin nhắn mới
        </button>
      ) : null}
      <ChatComposer
        conversationId={conversationId}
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
