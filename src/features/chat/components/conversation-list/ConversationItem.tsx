import type { ChatConversation } from '../../types/chat.types'
import { ChatPersonAvatar } from '../ChatPersonAvatar'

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
      <ChatPersonAvatar
        className="chat-conv-avatar"
        name={conversation.name}
        seed={conversation.id}
        src={conversation.kind === 'direct' ? conversation.peerAvatarUrl : null}
      />
      <span className="chat-conv-top">
        <span className="chat-conv-name">{conversation.name}</span>
      </span>
      <span className="chat-conv-preview">{conversation.preview}</span>
      <span className="chat-conv-time">{conversation.time}</span>
      {conversation.unread > 0 ? <span className="chat-conv-unread">{conversation.unread}</span> : null}
    </button>
  )
}
