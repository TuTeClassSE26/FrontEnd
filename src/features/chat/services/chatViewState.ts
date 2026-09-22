let activeConversationId: string | null = null
let nearBottom = true

export function setChatViewState(conversationId: string | null, atBottom = true) {
  activeConversationId = conversationId
  nearBottom = atBottom
}

export function setChatViewNearBottom(atBottom: boolean) {
  nearBottom = atBottom
}

export function getChatViewState() {
  return {
    activeConversationId,
    nearBottom,
  }
}
