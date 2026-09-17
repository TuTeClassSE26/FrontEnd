export interface ChatConversationDto {
  conversationId: string
  classId: string
  kind: 'Class' | 'Direct'
  status: string
  accessState: 'Active' | 'ReadOnly'
  canSend: boolean
  canRead: boolean
  unreadCount: number
  lastSequence: number
  lastMessagePreview: string | null
  lastMessageAt: string | null
  peerUserId: string | null
  peerDisplayName: string | null
  peerAvatarUrl: string | null
  peerStudentId: string | null
  memberCount: number | null
}

export interface ChatUnreadClassDto {
  classId: string
  className: string
  unreadCount: number
}

export interface ChatUnreadSummaryDto {
  totalUnread: number
  classes: ChatUnreadClassDto[]
}

export interface ChatUserPreferencesDto {
  soundEnabled: boolean
  doNotDisturb: boolean
}

export interface ChatAttachmentDto {
  attachmentId: string
  conversationId: string
  messageId: string | null
  originalFileName: string
  mediaKind: 'Document' | 'Image' | 'Archive' | string
  contentType: string
  sizeBytes: number
  width: number | null
  height: number | null
  durationMs?: number | null
  status: string
}

export interface ChatAttachmentListItemDto extends ChatAttachmentDto {
  sentAt: string
  sequence: number
  senderDisplayName: string
}

export interface ChatAttachmentListDto {
  items: ChatAttachmentListItemDto[]
  hasMore: boolean
  nextBeforeSequence: number | null
}

export interface ChatMessageLinkDto {
  messageLinkId: string
  messageId: string
  url: string
  title: string
  host: string
  sentAt: string
  sequence: number
  senderDisplayName: string
}

export interface ChatMessageLinkListDto {
  items: ChatMessageLinkDto[]
  hasMore: boolean
  nextBeforeSequence: number | null
}

export interface ChatContentPartDto {
  type: string
  text?: string | null
  userId?: string | null
}

export interface ChatReplyPreviewDto {
  status: 'Available' | 'Retracted' | 'Unavailable' | 'HiddenForMe' | string
  messageId?: string | null
  senderDisplayName?: string | null
  snippet?: string | null
  mediaLabel?: string | null
}

export interface ChatReactionSummaryDto {
  emojiCode: string
  count: number
  mine: boolean
}

export interface ChatMessageCapabilitiesDto {
  canReply: boolean
  canReact: boolean
  canRecall: boolean
  canDeleteForMe: boolean
  canPin?: boolean
  canUnpin?: boolean
}

export interface ChatMessageDto {
  messageId: string
  conversationId: string
  sequence: number
  senderUserId: string
  senderDisplayName: string
  senderRole: 'Teacher' | 'Student' | string
  clientMessageId: string
  text: string | null
  kind: string
  sentAt: string
  attachments?: ChatAttachmentDto[]
  contentParts?: ChatContentPartDto[]
  isRetracted?: boolean
  replyPreview?: ChatReplyPreviewDto | null
  reactions?: ChatReactionSummaryDto[]
  capabilities?: ChatMessageCapabilitiesDto
  isPinned?: boolean
}

export interface ChatMentionCandidateDto {
  userId: string
  displayName: string
  role: string
}

export interface ChatMentionCandidateListDto {
  items: ChatMentionCandidateDto[]
}

export interface ChatMessageListDto {
  items: ChatMessageDto[]
  hasMore: boolean
  nextBeforeSequence: number | null
}

export interface ChatPinnedMessageDto {
  pinId: string
  messageId: string | null
  senderDisplayName: string | null
  preview: string | null
  mediaLabel: string | null
  pinnedAt: string
  canUnpin: boolean
  isHiddenPlaceholder: boolean
}

export interface ChatPinnedMessageListDto {
  items: ChatPinnedMessageDto[]
  pinLimit: number
  canManagePins: boolean
}

export interface ChatReadStateDto {
  conversationId: string
  lastReadSequence: number
}

export interface SendChatMessageRequest {
  clientMessageId: string
  text: string
  attachmentIds?: string[]
  contentParts?: ChatContentPartDto[]
  replyToMessageId?: string | null
}

export interface UpdateChatReadStateRequest {
  lastReadSequence: number
}
