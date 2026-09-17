export const chatQueryKeys = {
  all: (userId: string) => ['chat', userId] as const,
  unreadSummary: (userId: string) =>
    [...chatQueryKeys.all(userId), 'unread-summary'] as const,
  preferences: (userId: string) =>
    [...chatQueryKeys.all(userId), 'preferences'] as const,
  conversations: (userId: string, classId: string) =>
    [...chatQueryKeys.all(userId), 'conversations', classId] as const,
  messages: (userId: string, conversationId: string) =>
    [...chatQueryKeys.all(userId), 'messages', conversationId] as const,
  pins: (userId: string, conversationId: string) =>
    [...chatQueryKeys.all(userId), 'pins', conversationId] as const,
  attachments: (conversationId: string, mediaKind: 'Image' | 'File') =>
    ['chat', 'attachments', conversationId, mediaKind] as const,
  attachmentsPreview: (conversationId: string, mediaKind: 'Image' | 'File') =>
    ['chat', 'attachments-preview', conversationId, mediaKind] as const,
  links: (conversationId: string) =>
    ['chat', 'links', conversationId] as const,
  linksPreview: (conversationId: string) =>
    ['chat', 'links-preview', conversationId] as const,
}
