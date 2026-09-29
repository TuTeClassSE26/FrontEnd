import { useEffect, useRef, useState } from 'react'
import type { ChatPinnedMessage } from '../../types/chat.types'
import { pinPreviewLabel } from '../../utils/chatLinks'
import { ChatChevronDownIcon, ChatChevronUpIcon, ChatPinIcon } from './ChatIcons'

interface ChatPinBarProps {
  pins: ChatPinnedMessage[]
  loading?: boolean
  expanded: boolean
  onToggleExpanded: () => void
  onJump: (messageId: string) => void
  onUnpin: (pinId: string) => void
}

export function ChatPinBar({ pins, loading = false, expanded, onToggleExpanded, onJump, onUnpin }: ChatPinBarProps) {
  if (pins.length === 0) {
    if (loading) return <div className="chat-pin-bar chat-pin-bar--placeholder" aria-hidden="true" />
    return null
  }
  const latest = pins[0]
  if (!latest) return null
  const extraCount = Math.max(0, pins.length - 1)
  const showList = expanded && extraCount > 0

  if (showList) {
    return (
      <div className="chat-pin-bar">
        <div className="chat-pin-list-head">
          <span>Danh sách ghim ({pins.length})</span>
          <button type="button" onClick={onToggleExpanded} aria-expanded="true">
            Thu gọn
            <ChatChevronUpIcon />
          </button>
        </div>
        <div className="chat-pin-list">
          {pins.map(item => (
            <PinRow key={item.pinId} item={item} onJump={onJump} onUnpin={onUnpin} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="chat-pin-bar">
      <PinRow
        item={latest}
        extraCount={extraCount}
        onToggleExpanded={onToggleExpanded}
        onJump={onJump}
        onUnpin={onUnpin}
      />
    </div>
  )
}

function pinBodyText(item: ChatPinnedMessage) {
  if (item.isHiddenPlaceholder) return 'Tin nhắn bạn đã xóa'
  const preview = pinPreviewLabel(item)
  return item.senderDisplayName ? `${item.senderDisplayName}: ${preview}` : preview
}

function PinRow({
  item,
  extraCount = 0,
  onToggleExpanded,
  onJump,
  onUnpin,
}: {
  item: ChatPinnedMessage
  extraCount?: number
  onToggleExpanded?: () => void
  onJump: (messageId: string) => void
  onUnpin: (pinId: string) => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuWrapRef = useRef<HTMLDivElement>(null)
  const clickable = Boolean(item.messageId) && !item.isHiddenPlaceholder

  useEffect(() => {
    if (!menuOpen) return
    const close = (event: MouseEvent) => {
      if (!menuWrapRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuOpen])

  return (
    <div className="chat-pin-row">
      <button
        type="button"
        className="chat-pin-row-main"
        disabled={!clickable}
        onClick={() => {
          if (item.messageId) onJump(item.messageId)
        }}
      >
        <span className="chat-pin-row-icon" aria-hidden="true"><ChatPinIcon /></span>
        <span className="chat-pin-row-copy">
          <b>Tin nhắn</b>
          <span>{pinBodyText(item)}</span>
        </span>
      </button>
      <div className="chat-pin-row-actions">
        {extraCount > 0 && onToggleExpanded ? (
          <button
            type="button"
            className="chat-pin-count"
            onClick={onToggleExpanded}
            aria-expanded={false}
          >
            +{extraCount} ghim
            <ChatChevronDownIcon />
          </button>
        ) : null}
        {item.canUnpin ? (
          <div className="chat-pin-row-menu" ref={menuWrapRef}>
            <button
              type="button"
              className="chat-pin-more-btn"
              aria-label="Thao tác ghim"
              onClick={() => setMenuOpen(open => !open)}
            >
              ⋮
            </button>
            {menuOpen ? (
              <div className="chat-pin-menu" role="menu">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onUnpin(item.pinId)
                  }}
                >
                  Bỏ ghim
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
