import type { ChatConversation } from '../../types/chat.types'
import { chatAvatarColor, chatInitials } from '../../utils/chat.utils'

interface ConversationItemProps {
  conversation: ChatConversation
  active: boolean
  onSelect: (id: string) => void
}

export function ConversationItem({ conversation, active, onSelect }: ConversationItemProps) {
  return (
    <button
      type="button"
      className={`chat-conv-item${active ? ' active' : ''}`}
      onClick={() => onSelect(conversation.id)}
    >
      <span className="chat-conv-avatar" style={{ background: chatAvatarColor(conversation.id) }}>
        {chatInitials(conversation.name)}
      </span>
      <span className="chat-conv-top">
        <span className="chat-conv-name">{conversation.name}</span>
      </span>
      <span className="chat-conv-preview">{conversation.preview}</span>
      <span className="chat-conv-time">{conversation.time}</span>
      {conversation.unread > 0 ? <span className="chat-conv-unread">{conversation.unread}</span> : null}
    </button>
  )
}
