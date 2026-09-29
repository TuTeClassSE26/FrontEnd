import type { StudentChatFlow } from '../../hooks/useStudentChat'
import { ChatClassSwitch } from '../conversation-list/ChatClassSwitch'
import { ConversationList } from '../conversation-list/ConversationList'
import { ChatStudentInfo } from '../student-info/ChatStudentInfo'
import { ChatThread } from '../thread/ChatThread'
import '../../chat.css'

interface StudentChatScreenProps {
  flow: StudentChatFlow
}

export function StudentChatScreen({ flow }: StudentChatScreenProps) {
  const { thread, selection } = flow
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
            variant="student"
            className={thread.className}
            subject={thread.subject}
            selected={selection.selectedClass}
            classes={selection.filteredClasses}
            selectedId={selection.selectedClassId ?? ''}
            filter={selection.filter}
            isOpen={selection.isClassDrawerOpen}
            onOpen={selection.openClassDrawer}
            onClose={selection.closeClassDrawer}
            onSelect={selection.selectClass}
            onCycleFilter={selection.cycleFilter}
          />
          <ConversationList
            conversations={thread.filteredConversations}
            activeId={thread.conversationId}
            search={thread.search}
            unreadOnly={thread.unreadOnly}
            searchPlaceholder="Tìm hội thoại..."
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
