import type { TeacherChatFlow } from '../../hooks/useTeacherChat'
import { ChatClassSwitch } from '../conversation-list/ChatClassSwitch'
import { ConversationList } from '../conversation-list/ConversationList'
import { ChatStudentInfo } from '../student-info/ChatStudentInfo'
import { ChatThread } from '../thread/ChatThread'
import '../../chat.css'

interface TeacherChatScreenProps {
  flow: TeacherChatFlow
}

export function TeacherChatScreen({ flow }: TeacherChatScreenProps) {
  const { thread } = flow
  const emptyMessage = thread.errorMessage
    ? thread.errorMessage
    : thread.isLoading
      ? 'Đang tải…'
      : thread.conversations.length === 0
        ? 'Chưa có hội thoại'
        : 'Không có hội thoại phù hợp.'

  return (
    <main className="chat-page">
      <div className="chat-layout">
        <aside className={`chat-list-panel${thread.isMobileThreadOpen ? '' : ' chat-mobile-show'}`}>
          <ChatClassSwitch
            variant="teacher"
            subject={thread.subject}
            selectedClass={flow.selectedClass}
            classes={flow.classes}
            filter={flow.classFilter}
            isOpen={flow.isClassDrawerOpen}
            onOpen={flow.openClassDrawer}
            onClose={flow.closeClassDrawer}
            onSelect={flow.selectClass}
          />
          <ConversationList
            conversations={thread.filteredConversations}
            activeId={thread.conversationId}
            search={thread.search}
            unreadOnly={thread.unreadOnly}
            emptyMessage={emptyMessage}
            onSearch={thread.setSearch}
            onToggleUnread={thread.toggleUnreadOnly}
            onSelect={thread.selectConversation}
          />
        </aside>
        <ChatThread
          conversation={thread.activeConversation}
          viewer={thread.viewer}
          currentUserId={thread.currentUserId}
          draft={thread.draft}
          canSend={thread.canSend}
          isSending={thread.isSending}
          showBack={thread.isMobileThreadOpen}
          onBack={thread.closeThread}
          onDraftChange={thread.setDraft}
          onSend={thread.sendDraft}
          pendingAttachments={thread.pendingAttachments}
          onPickFiles={thread.attachFiles}
          onRemovePending={thread.removePendingAttachment}
          pendingMentions={thread.pendingMentions}
          onMentionsChange={thread.setPendingMentions}
          replyTarget={thread.replyTarget}
          onClearReply={() => thread.setReplyTarget(null)}
          onInsertEmoji={thread.insertEmoji}
          highlightMessageId={thread.highlightMessageId}
          onReply={thread.setReplyTarget}
          onRecall={thread.recallMessage}
          onHide={thread.hideMessage}
          onToggleReaction={thread.toggleReaction}
          onJumpQuote={thread.jumpToMessage}
          pins={thread.pins}
          pinsExpanded={thread.pinsExpanded}
          onTogglePinsExpanded={thread.togglePinsExpanded}
          onPin={thread.pinMessage}
          onUnpinPin={thread.unpinPin}
          onUnpinMessage={thread.unpinMessage}
          pinsLoading={thread.pinsLoading}
          hasMoreOlder={thread.hasMoreOlder}
          isLoadingOlder={thread.isLoadingOlder}
          onLoadOlder={thread.loadOlderMessages}
          onNearBottomChange={thread.setNearBottom}
          doNotDisturb={thread.doNotDisturb}
          onToggleDoNotDisturb={thread.toggleDoNotDisturb}
          messagesReady={thread.messagesReady}
        />
        <ChatStudentInfo
          conversation={thread.activeConversation}
          className={thread.className}
          subject={thread.subject}
          tab={thread.infoTab}
          onTabChange={thread.setInfoTab}
          viewer={thread.viewer}
        />
      </div>
    </main>
  )
}
