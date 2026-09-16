export const chatQueryKeys = {
  all: (userId: string) => ['chat', userId] as const,
  conversations: (userId: string, classId: string) =>
    [...chatQueryKeys.all(userId), 'conversations', classId] as const,
  messages: (userId: string, conversationId: string) =>
    [...chatQueryKeys.all(userId), 'messages', conversationId] as const,
  pins: (userId: string, conversationId: string) =>
    [...chatQueryKeys.all(userId), 'pins', conversationId] as const,
  attachments: (conversationId: string, mediaKind: 'Image' | 'File') =>
    ['chat', 'attachments', conversationId, mediaKind] as const,
  links: (conversationId: string) =>
    ['chat', 'links', conversationId] as const,
}
