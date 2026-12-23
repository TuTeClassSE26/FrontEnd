import type { ChatConversation } from '../../types/chat.types'
import { ChatPersonAvatar } from '../ChatPersonAvatar'
import { ChatPinIcon } from '../thread/ChatIcons'

interface ConversationItemProps {
  conversation: ChatConversation
  active: boolean
  onSelect: (id: string) => void
}

export function ConversationItem({ conversation, active, onSelect }: ConversationItemProps) {
  const hasUnread = conversation.unread > 0
  return (
    <button
      type="button"
      className={`chat-conv-item${active ? ' active' : ''}${hasUnread ? ' is-unread' : ''}`}
      aria-label={hasUnread ? `${conversation.name}, ${conversation.unread} tin chưa đọc` : undefined}
      onClick={() => onSelect(conversation.id)}
    >
      <ChatPersonAvatar
        className="chat-conv-avatar"
        name={conversation.name}
        seed={conversation.id}
        src={conversation.kind === 'direct' ? conversation.peerAvatarUrl : null}
      />
      <span className="chat-conv-top">
        {hasUnread ? <span className="chat-conv-dot" aria-hidden="true" /> : null}
        <span className="chat-conv-name">{conversation.name}</span>
        {conversation.kind === 'class' ? (
          <span className="chat-conv-pin" title="Luôn ở đầu danh sách" aria-label="Đã ghim">
            <ChatPinIcon />
          </span>
        ) : null}
      </span>
      <span className="chat-conv-preview">{conversation.preview}</span>
      <span className="chat-conv-time">{conversation.time}</span>
      {conversation.unread > 0 ? <span className="chat-conv-unread">{conversation.unread}</span> : null}
    </button>
  )
}
