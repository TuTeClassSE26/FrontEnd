import type { ChatConversation } from '../../types/chat.types'
import { ChatFilterIcon, ChatSearchIcon } from '../thread/ChatIcons'
import { ConversationItem } from './ConversationItem'

interface ConversationListProps {
  conversations: ChatConversation[]
  activeId: string | null
  search: string
  unreadOnly: boolean
  searchPlaceholder?: string
  emptyMessage: string
  onSearch: (value: string) => void
  onToggleUnread: () => void
  onSelect: (id: string) => void
}

export function ConversationList({
  conversations,
  activeId,
  search,
  unreadOnly,
  searchPlaceholder = 'Tìm học sinh...',
  emptyMessage,
  onSearch,
  onToggleUnread,
  onSelect,
}: ConversationListProps) {
  return (
    <>
      <div className="chat-list-search">
        <label className="chat-search">
          <ChatSearchIcon />
          <input
            value={search}
            onChange={event => onSearch(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
        </label>
        <button
          type="button"
          className={`chat-filter-btn${unreadOnly ? ' is-active' : ''}`}
          title="Lọc chưa đọc"
          aria-pressed={unreadOnly}
          onClick={onToggleUnread}
        >
          <ChatFilterIcon />
        </button>
      </div>
      <div className="chat-list-toolbar">
        <span className="chat-list-label">Hội thoại</span>
        <div className="chat-list-toolbar-right">
          <button type="button" className="chat-link-btn" onClick={onToggleUnread}>
            {unreadOnly ? 'Tất cả' : 'Chưa đọc'}
          </button>
        </div>
      </div>
      <div className="chat-conv-list">
        {conversations.length === 0 ? <p className="chat-empty">{emptyMessage}</p> : conversations.map(conversation => (
          <ConversationItem
            key={conversation.id}
            conversation={conversation}
            active={conversation.id === activeId}
            onSelect={onSelect}
          />
        ))}
      </div>
    </>
  )
}
