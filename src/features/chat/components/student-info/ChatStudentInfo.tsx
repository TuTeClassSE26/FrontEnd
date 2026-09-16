import type { ChatConversation, ChatInfoTab, ChatViewer } from '../../types/chat.types'
import { chatAvatarColor, chatInitials } from '../../utils/chat.utils'
import { ChatActivityGlyph, ChatAlertIcon, ChatWarnIcon } from '../thread/ChatIcons'
import { ChatMediaLibrary } from './ChatMediaLibrary'

interface ChatStudentInfoProps {
  conversation: ChatConversation | null
  className: string
  subject?: string
  tab: ChatInfoTab
  onTabChange: (tab: ChatInfoTab) => void
  viewer: ChatViewer
}

export function ChatStudentInfo({ conversation, className, tab, onTabChange, viewer }: ChatStudentInfoProps) {
  if (!conversation) return <aside className="chat-info-panel" />

  if (conversation.kind === 'class') {
    return (
      <aside className="chat-info-panel">
        <div className="chat-info-head">
          <h3>Tổng quan lớp</h3>
        </div>
        <div className="chat-info-profile">
          <div className="chat-info-avatar-wrap">
            <span className="chat-info-avatar" style={{ background: chatAvatarColor(conversation.id) }}>
              {chatInitials(className)}
            </span>
          </div>
          <b>{className}</b>
          <div className="chat-info-id">{conversation.memberCount ?? 0} học sinh</div>
        </div>
        <div className="chat-info-body">
          <ChatMediaLibrary conversation={conversation} />
        </div>
      </aside>
    )
  }

  return (
    <aside className="chat-info-panel">
      <div className="chat-info-head">
        <h3>{viewer === 'student' ? 'Giáo viên' : 'Học sinh'}</h3>
      </div>
      <div className="chat-info-profile">
        <div className="chat-info-avatar-wrap">
          <span className="chat-info-avatar" style={{ background: chatAvatarColor(conversation.id) }}>
            {chatInitials(conversation.name)}
          </span>
        </div>
        <b>{conversation.name}</b>
      </div>
      <div className="chat-info-tabs">
        <button type="button" className={`chat-info-tab${tab === 'overview' ? ' active' : ''}`} onClick={() => onTabChange('overview')}>Tổng quan</button>
        <button type="button" className={`chat-info-tab${tab === 'docs' ? ' active' : ''}`} onClick={() => onTabChange('docs')}>Tài liệu</button>
        <button type="button" className={`chat-info-tab${tab === 'notes' ? ' active' : ''}`} onClick={() => onTabChange('notes')}>Ghi chú</button>
      </div>
      <div className="chat-info-body">
        {tab === 'docs' ? <ChatMediaLibrary conversation={conversation} /> : null}
        {tab === 'notes' ? (
          conversation.note ? <div className="chat-note-box">{conversation.note}</div> : <p className="chat-empty">Chưa có ghi chú.</p>
        ) : null}
        {tab === 'overview' ? (
          <>
            {conversation.stats ? (
              <div className="chat-stat-grid">
                <div className="chat-stat-card"><b>{conversation.stats.attendance}</b><small>Chuyên cần</small></div>
                <div className="chat-stat-card"><b>{conversation.stats.homework}</b><small>Bài tập</small></div>
              </div>
            ) : <p className="chat-empty">Chưa có thông tin tổng quan.</p>}
            {conversation.alert ? (
              <div className="chat-alert-banner">
                <ChatAlertIcon />
                <span>{conversation.alert}</span>
              </div>
            ) : null}
            {conversation.warning ? (
              <section className="chat-info-section">
                <div className="chat-info-section-head"><h4>Lưu ý</h4></div>
                <div className="chat-note-tags">
                  <span className="chat-warn-tag"><ChatWarnIcon />{conversation.warning}</span>
                </div>
              </section>
            ) : null}
            {conversation.note ? (
              <section className="chat-info-section">
                <div className="chat-info-section-head"><h4>Ghi chú</h4></div>
                <div className="chat-note-box">{conversation.note}</div>
              </section>
            ) : null}
            {(conversation.activities ?? []).length > 0 ? (
              <section className="chat-info-section">
                <div className="chat-info-section-head"><h4>Hoạt động</h4></div>
                {(conversation.activities ?? []).map(activity => (
                  <div key={`${activity.label}-${activity.time}`} className="chat-activity-item">
                    <span className={`chat-activity-icon chat-activity-icon--${activity.icon}`}>
                      <ChatActivityGlyph kind={activity.icon} />
                    </span>
                    <div className="chat-activity-body">
                      <b>{activity.label}</b>
                      <small>{activity.time}</small>
                    </div>
                  </div>
                ))}
              </section>
            ) : null}
          </>
        ) : null}
      </div>
    </aside>
  )
}
