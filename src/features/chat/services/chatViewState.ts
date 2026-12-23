let activeConversationId: string | null = null
let activeClassId: string | null = null
let nearBottom = true

export function setChatViewState(conversationId: string | null, atBottom = true, classId: string | null = null) {
  activeConversationId = conversationId
  activeClassId = classId
  nearBottom = atBottom
}

export function setChatViewNearBottom(atBottom: boolean) {
  nearBottom = atBottom
}

export function getChatViewState() {
  return {
    activeConversationId,
    activeClassId,
    nearBottom,
  }
}
