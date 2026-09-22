import type { ChatConversationDto } from '../types/chat.api'

const conversations = new Map<string, ChatConversationDto>()

export function rememberConversations(items: ChatConversationDto[] | undefined) {
  for (const item of items ?? []) {
    conversations.set(item.conversationId, item)
  }
}

export function getCachedConversation(conversationId: string) {
  return conversations.get(conversationId)
}

export function forgetConversations() {
  conversations.clear()
}
