import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { message as antdMessage, Modal } from 'antd'
import { fetchChatAttachmentContent } from '../../api/chat.api'
import type { ChatImage, ChatMessage, ChatViewer } from '../../types/chat.types'
import { CHAT_REACTION_EMOJIS, isOutgoingMessage } from '../../utils/chat.utils'
import { ChatLinkedText } from './ChatLinkedText'
import { ChatAudioPlayer } from './ChatAudioPlayer'
import { ChatFileCard } from './ChatFileCard'
import { ChatLikeIcon, ChatPinIcon, ChatReadIcon, ChatReplyIcon } from './ChatIcons'

interface MessageBubbleProps {
  message: ChatMessage
  viewer: ChatViewer
  currentUserId: string
  showSender: boolean
  highlighted?: boolean
  onOpenImage?: (attachmentId: string) => void
  onReply?: (message: ChatMessage) => void
  onRecall?: (messageId: string) => void
  onHide?: (messageId: string) => void
  onToggleReaction?: (messageId: string, emojiCode: string, mine: boolean) => void
  onJumpQuote?: (messageId: string) => void
  onPin?: (messageId: string) => void
  onUnpin?: (messageId: string) => void
}

export function MessageBubble({
  message,
  viewer,
  currentUserId,
  showSender,
  highlighted = false,
  onOpenImage,
  onReply,
  onRecall,
  onHide,
  onToggleReaction,
  onJumpQuote,
  onPin,
  onUnpin,
}: MessageBubbleProps) {
  const direction = isOutgoingMessage(
    viewer,
    message.senderRole,
    message.senderName,
    '',
    message.senderUserId,
    currentUserId,
  ) ? 'out' : 'in'
  const files = message.files ?? (message.file ? [message.file] : [])
  const images = message.images ?? []
  const audio = message.audio ?? []
  const capabilities = message.capabilities
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuAbove, setMenuAbove] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const rowRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const longPressRef = useRef<number | undefined>(undefined)

  useLayoutEffect(() => {
    if (!menuOpen) {
      setMenuAbove(false)
      return
    }
    const placeMenu = () => {
      const menu = menuRef.current
      const row = rowRef.current
      const body = row?.closest('.chat-chat-body')
      if (!menu || !row || !body) return
      const bodyRect = body.getBoundingClientRect()
      const rowRect = row.getBoundingClientRect()
      const menuHeight = menu.offsetHeight || 220
      const gap = 8
      const spaceBelow = bodyRect.bottom - rowRect.bottom
      const spaceAbove = rowRect.top - bodyRect.top
      setMenuAbove(spaceBelow < menuHeight + gap && spaceAbove > spaceBelow)
    }
    placeMenu()
    const body = rowRef.current?.closest('.chat-chat-body')
    body?.addEventListener('scroll', placeMenu, { passive: true })
    window.addEventListener('resize', placeMenu)
    return () => {
      body?.removeEventListener('scroll', placeMenu)
      window.removeEventListener('resize', placeMenu)
    }
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen && !pickerOpen) return
    const close = (event: Event) => {
      if (!rowRef.current?.contains(event.target as Node)) {
        setMenuOpen(false)
        setPickerOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      setPickerOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen, pickerOpen])

  const confirmRecall = () => {
    setMenuOpen(false)
    Modal.confirm({
      title: 'Thu hồi tin nhắn?',
      content: 'Mọi người sẽ thấy “Tin nhắn đã thu hồi”. Không khôi phục được.',
      okText: 'Thu hồi',
      cancelText: 'Hủy',
      onOk: () => onRecall?.(message.id),
    })
  }

  const confirmHide = () => {
    setMenuOpen(false)
    Modal.confirm({
      title: 'Xóa chỉ ở phía tôi?',
      content: 'Tin này ẩn với tài khoản của bạn. Người khác vẫn thấy.',
      okText: 'Xóa',
      cancelText: 'Hủy',
      onOk: () => onHide?.(message.id),
    })
  }

  const copyMessage = async () => {
    setMenuOpen(false)
    const text = message.text.trim()
      || (audio.length ? 'Ghi âm' : images.length ? 'Ảnh' : files.length ? 'File' : '')
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      void antdMessage.success('Đã sao chép')
    } catch {
      void antdMessage.error('Không sao chép được tin nhắn.')
    }
  }

  const openPicker = () => {
    setMenuOpen(false)
    setPickerOpen(true)
  }

  const onContextMenu = (event: ReactMouseEvent) => {
    event.preventDefault()
    setPickerOpen(false)
    setMenuOpen(true)
  }

  const startLongPress = () => {
    longPressRef.current = window.setTimeout(() => {
      setPickerOpen(false)
      setMenuOpen(true)
    }, 450)
  }
  const cancelLongPress = () => {
    if (longPressRef.current) window.clearTimeout(longPressRef.current)
  }

  const react = (emoji: string) => {
    const mine = message.reactions?.some(item => item.emojiCode === emoji && item.mine) ?? false
    onToggleReaction?.(message.id, emoji, mine)
    setPickerOpen(false)
  }

  const rowClass = [
    'chat-bubble-row',
    `chat-bubble-row--${direction}`,
    highlighted ? 'is-highlight' : '',
    menuOpen || pickerOpen ? 'is-menu-open' : '',
  ].filter(Boolean).join(' ')

  if (message.isRetracted) {
    return (
      <div
        ref={rowRef}
        className={rowClass}
        data-message-id={message.id}
        onContextMenu={onContextMenu}
        onTouchStart={startLongPress}
        onTouchEnd={cancelLongPress}
        onTouchMove={cancelLongPress}
      >
        <div className="chat-bubble-cluster">
          <div className="chat-bubble chat-bubble--tombstone">Tin nhắn đã thu hồi</div>
          {capabilities?.canDeleteForMe ? (
            <div className="chat-hover-actions">
              <button
                type="button"
                className="chat-hover-more"
                aria-label="Thao tác tin nhắn"
                onClick={() => setMenuOpen(open => !open)}
              >
                ⋮
              </button>
            </div>
          ) : null}
          {menuOpen && capabilities?.canDeleteForMe ? (
            <div ref={menuRef} className={`chat-message-menu${menuAbove ? ' is-above' : ''}`} role="menu">
              <button type="button" onClick={confirmHide}>Xóa chỉ ở phía tôi</button>
            </div>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <div
      ref={rowRef}
      className={rowClass}
      data-message-id={message.id}
      onContextMenu={onContextMenu}
      onTouchStart={startLongPress}
      onTouchEnd={cancelLongPress}
      onTouchMove={cancelLongPress}
    >
      <div className="chat-bubble-cluster">
        <div className="chat-bubble">
          {showSender ? <div className="chat-sender-name">{message.senderName}</div> : null}
          {message.replyPreview ? (
            <button
              type="button"
              className="chat-quote"
              onClick={() => {
                if (message.replyPreview?.status === 'Available' && message.replyPreview.messageId) {
                  onJumpQuote?.(message.replyPreview.messageId)
                }
              }}
            >
              <QuoteLabel preview={message.replyPreview} />
            </button>
          ) : null}
          {message.text ? <ChatLinkedText text={message.text} /> : null}
          {images.length > 0 ? (
            <div className="chat-image-grid" data-count={Math.min(images.length, 5)}>
              {images.map(image => (
                <div key={image.attachmentId} className="chat-image-cell">
                  <ChatInlineImage image={image} onOpen={onOpenImage} />
                </div>
              ))}
            </div>
          ) : null}
          {audio.map(item => (
            <ChatAudioPlayer key={item.attachmentId} audio={item} />
          ))}
          {files.map(file => (
            <ChatFileCard key={file.attachmentId} file={file} />
          ))}
          <div className="chat-bubble-time">
            {message.isPinned ? <span className="chat-pin-badge" title="Đã ghim"><ChatPinIcon /></span> : null}
            {message.time}
            {direction === 'out' && message.read ? <span className="chat-read-icon"><ChatReadIcon /></span> : null}
          </div>
          {pickerOpen && capabilities?.canReact ? (
            <div className="chat-reaction-picker" role="list">
              {CHAT_REACTION_EMOJIS.map(emoji => (
                <button key={emoji} type="button" onClick={() => react(emoji)}>
                  {emoji}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        {capabilities?.canReact || (message.reactions ?? []).length > 0 ? (
          <div className="chat-reaction-counts">
            {(message.reactions ?? []).length > 0 ? (
              message.reactions!.map(item => (
                <button
                  key={item.emojiCode}
                  type="button"
                  className={item.mine ? 'is-mine' : undefined}
                  onClick={() => {
                    if (!capabilities?.canReact) return
                    openPicker()
                  }}
                  disabled={!capabilities?.canReact}
                >
                  {item.emojiCode} {item.count}
                </button>
              ))
            ) : (
              <button
                type="button"
                className="chat-reaction-trigger"
                aria-label="Cảm xúc"
                onClick={openPicker}
              >
                <ChatLikeIcon />
              </button>
            )}
          </div>
        ) : null}
        <div className="chat-hover-actions">
          {capabilities?.canReply ? (
            <button
              type="button"
              className="chat-hover-reply"
              title="Trả lời"
              aria-label="Trả lời"
              onClick={() => onReply?.(message)}
            >
              <ChatReplyIcon />
            </button>
          ) : null}
          <button
            type="button"
            className="chat-hover-more"
            aria-label="Thao tác tin nhắn"
            onClick={() => {
              setPickerOpen(false)
              setMenuOpen(open => !open)
            }}
          >
            ⋮
          </button>
        </div>
        {menuOpen ? (
          <div ref={menuRef} className={`chat-message-menu${menuAbove ? ' is-above' : ''}`} role="menu">
            {capabilities?.canReply ? (
              <button type="button" onClick={() => { setMenuOpen(false); onReply?.(message) }}>Trả lời</button>
            ) : null}
            {capabilities?.canReact ? (
              <button type="button" onClick={openPicker}>Cảm xúc</button>
            ) : null}
            <button type="button" onClick={() => void copyMessage()}>Copy tin nhắn</button>
            {message.isPinned && capabilities?.canUnpin ? (
              <button type="button" onClick={() => { setMenuOpen(false); onUnpin?.(message.id) }}>Bỏ ghim</button>
            ) : capabilities?.canPin ? (
              <button type="button" onClick={() => { setMenuOpen(false); onPin?.(message.id) }}>Ghim tin nhắn</button>
            ) : null}
            {capabilities?.canRecall ? (
              <button type="button" onClick={confirmRecall}>Thu hồi</button>
            ) : null}
            {capabilities?.canDeleteForMe ? (
              <button type="button" onClick={confirmHide}>Xóa chỉ ở phía tôi</button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}

function QuoteLabel({ preview }: { preview: NonNullable<ChatMessage['replyPreview']> }) {
  if (preview.status === 'Retracted') return <span>Tin nhắn đã thu hồi</span>
  if (preview.status === 'HiddenForMe') return <span>Bạn đã xóa tin nhắn gốc</span>
  if (preview.status !== 'Available') return <span>Tin nhắn gốc không khả dụng</span>
  return (
    <>
      <strong>{preview.senderDisplayName}</strong>
      <span>{preview.snippet || preview.mediaLabel || 'Tin nhắn'}</span>
    </>
  )
}

function ChatInlineImage({
  image,
  onOpen,
}: {
  image: ChatImage
  onOpen?: (attachmentId: string) => void
}) {
  const [src, setSrc] = useState(image.previewUrl)

  useEffect(() => {
    if (image.previewUrl) {
      setSrc(image.previewUrl)
      return
    }
    let objectUrl: string | undefined
    let cancelled = false
    void fetchChatAttachmentContent(image.attachmentId)
      .then(blob => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        setSrc(objectUrl)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [image.attachmentId, image.previewUrl])

  if (!src) {
    return <div className="chat-image-loading">{image.name}</div>
  }

  return (
    <button
      type="button"
      className="chat-image"
      onClick={() => onOpen?.(image.attachmentId)}
      aria-label={`Xem ${image.name}`}
    >
      <img src={src} alt="" />
    </button>
  )
}
