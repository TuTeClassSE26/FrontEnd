export type ChatChannelKind = 'class' | 'direct'
export type ChatTagTone = 'violet' | 'blue' | 'amber' | 'green' | 'rose' | 'muted'
export type ChatActivityIcon = 'violet' | 'green' | 'blue'
export type ChatInfoTab = 'overview' | 'docs' | 'notes'
export type ChatViewer = 'teacher' | 'student'

export type ChatFileType = 'pdf' | 'doc' | 'xls' | 'ppt' | 'txt' | 'zip' | 'rar' | 'audio'

export interface ChatFile {
  attachmentId: string
  conversationId: string
  name: string
  size: string
  sizeBytes: number
  type: ChatFileType
  mediaKind: 'Document' | 'Archive'
  contentType: string
}

export interface ChatAudio {
  attachmentId: string
  conversationId: string
  name: string
  contentType: string
  durationMs?: number | null
  previewUrl?: string
}

export interface ChatReplyPreview {
  status: 'Available' | 'Retracted' | 'Unavailable' | 'HiddenForMe' | string
  messageId?: string | null
  senderDisplayName?: string | null
  snippet?: string | null
  mediaLabel?: string | null
}

export interface ChatReactionSummary {
  emojiCode: string
  count: number
  mine: boolean
}

export interface ChatMessageCapabilities {
  canReply: boolean
  canReact: boolean
  canRecall: boolean
  canDeleteForMe: boolean
  canPin?: boolean
  canUnpin?: boolean
}

export interface ChatMentionCandidate {
  userId: string
  displayName: string
  role: string
  mentionAll?: boolean
}

export interface ChatPendingMention {
  userId: string
  displayName: string
  mentionAll?: boolean
}

export interface ChatLibraryItem {
  attachmentId: string
  conversationId: string
  name: string
  mediaKind: 'Image' | 'Document' | 'Archive'
  contentType: string
  size: string
  sizeBytes: number
  type?: ChatFile['type']
  senderName: string
  sentAt: string
  sequence: number
}

export interface ChatLibraryLink {
  messageLinkId: string
  messageId: string
  url: string
  title: string
  host: string
  senderName: string
  sentAt: string
  sequence: number
}

export interface ChatImage {
  attachmentId: string
  conversationId: string
  name: string
  contentType: string
  previewUrl?: string
}

export interface ChatPendingAttachment {
  localId: string
  file: File
  name: string
  size: string
  progress: number
  status: 'uploading' | 'ready' | 'error'
  attachmentId?: string
  previewUrl?: string
  error?: string
  mediaKind?: 'Image' | 'Document' | 'Archive' | 'Audio'
}

export interface ChatMessage {
  id: string
  senderName: string
  senderRole: 'teacher' | 'student'
  text: string
  time: string
  read?: boolean
  images?: ChatImage[]
  files?: ChatFile[]
  audio?: ChatAudio[]
  file?: ChatFile
  senderUserId?: string
  clientMessageId?: string
  sentAt?: string
  sequence?: number
  pending?: boolean
  isRetracted?: boolean
  replyPreview?: ChatReplyPreview | null
  reactions?: ChatReactionSummary[]
  capabilities?: ChatMessageCapabilities
  isPinned?: boolean
}

export interface ChatMessageGroup {
  date: string
  items: ChatMessage[]
}

export interface ChatConversation {
  id: string
  kind: ChatChannelKind
  name: string
  tag: { text: string; tone: ChatTagTone }
  preview: string
  time: string
  unread: number
  studentId?: string
  online?: boolean
  stats?: { attendance: string; homework: string; gpa: string }
  alert?: string | null
  warning?: string | null
  note?: string
  activities?: { icon: ChatActivityIcon; label: string; time: string }[]
  memberCount?: number
  canSend?: boolean
  lastSequence?: number
  lastMessageAt?: string | null
  classId?: string
  peerUserId?: string
  peerAvatarUrl?: string | null
  messages: ChatMessageGroup[]
}

export interface ChatClassRoom {
  className: string
  subject: string
  conversations: ChatConversation[]
}

export interface ChatPinnedMessage {
  pinId: string
  messageId: string | null
  senderDisplayName: string | null
  preview: string | null
  mediaLabel: string | null
  pinnedAt: string
  canUnpin: boolean
  isHiddenPlaceholder: boolean
}

export interface ChatWorkspace {
  rooms: ChatClassRoom[]
}

export interface ChatClassOption {
  classId: string
  className: string
  studentCount?: number
  subjectName?: string
  teacherDisplayName?: string
}

export interface ChatThreadController {
  viewer: ChatViewer
  search: string
  unreadOnly: boolean
  draft: string
  subject: string
  className: string
  conversations: ChatConversation[]
  filteredConversations: ChatConversation[]
  activeConversation: ChatConversation | null
  isMobileThreadOpen: boolean
  infoTab: ChatInfoTab
  isLoading: boolean
  errorMessage: string | null
  canSend: boolean
  isSending: boolean
  currentUserId: string
  setSearch: (value: string) => void
  toggleUnreadOnly: () => void
  setDraft: (value: string) => void
  selectConversation: (id: string) => void
  closeThread: () => void
  setInfoTab: (tab: ChatInfoTab) => void
  sendDraft: () => void
  pendingAttachments: ChatPendingAttachment[]
  attachFiles: (files: File[]) => void
  removePendingAttachment: (localId: string) => void
  insertEmoji: (emoji: string) => void
  replyTarget: ChatMessage | null
  setReplyTarget: (message: ChatMessage | null) => void
  pendingMentions: ChatPendingMention[]
  setPendingMentions: (mentions: ChatPendingMention[]) => void
  conversationId: string | null
  highlightMessageId: string | null
  messagesReady: boolean
  jumpToMessage: (messageId: string) => void
  loadOlderMessages: () => void
  hasMoreOlder: boolean
  isLoadingOlder: boolean
  recallMessage: (messageId: string) => void
  hideMessage: (messageId: string) => void
  toggleReaction: (messageId: string, emojiCode: string, mine: boolean) => void
  pinMessage: (messageId: string) => void
  unpinPin: (pinId: string) => void
  unpinMessage: (messageId: string) => void
  pins: ChatPinnedMessage[]
  pinsLoading: boolean
  pinsExpanded: boolean
  togglePinsExpanded: () => void
  recordingError: string | null
  doNotDisturb: boolean
  toggleDoNotDisturb: () => void
  setNearBottom: (value: boolean) => void
  retry: () => void
}
