import type { ChatConversation, ChatInfoTab, ChatViewer } from '../../types/chat.types'
import { ChatActivityGlyph, ChatAlertIcon, ChatWarnIcon } from '../thread/ChatIcons'
import { ChatPersonAvatar } from '../ChatPersonAvatar'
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

  const isClass = conversation.kind === 'class'
  const title = isClass ? 'Tổng quan lớp' : viewer === 'student' ? 'Giáo viên' : 'Học sinh'
  const displayName = isClass ? className : conversation.name

  return (
    <aside className="chat-info-panel">
      <div className="chat-info-head">
        <h3>{title}</h3>
      </div>
      <div className="chat-info-profile">
        <div className="chat-info-avatar-wrap">
          <ChatPersonAvatar
            className="chat-info-avatar"
            name={displayName}
            seed={conversation.id}
            src={isClass ? null : conversation.peerAvatarUrl}
          />
        </div>
        <b>{displayName}</b>
        {isClass ? <div className="chat-info-id">{conversation.memberCount ?? 0} học sinh</div> : null}
      </div>
      {isClass ? null : (
        <div className="chat-info-tabs">
          <button type="button" className={`chat-info-tab${tab === 'overview' ? ' active' : ''}`} onClick={() => onTabChange('overview')}>Tổng quan</button>
          <button type="button" className={`chat-info-tab${tab === 'docs' ? ' active' : ''}`} onClick={() => onTabChange('docs')}>Tài liệu</button>
          <button type="button" className={`chat-info-tab${tab === 'notes' ? ' active' : ''}`} onClick={() => onTabChange('notes')}>Ghi chú</button>
        </div>
      )}
      <div className="chat-info-body">
        {!isClass && tab === 'overview' ? (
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
        {!isClass && tab === 'notes' ? (
          conversation.note ? <div className="chat-note-box">{conversation.note}</div> : <p className="chat-empty">Chưa có ghi chú.</p>
        ) : null}
        <div hidden={!isClass && tab !== 'docs'}>
          <ChatMediaLibrary conversation={conversation} active={isClass || tab === 'docs'} />
        </div>
      </div>
    </aside>
  )
}
