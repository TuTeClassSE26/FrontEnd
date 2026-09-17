import type { ChatAttachmentDto, ChatAttachmentListItemDto, ChatConversationDto, ChatMessageDto, ChatMessageLinkDto } from '../types/chat.api'
import type { ChatAudio, ChatConversation, ChatFile, ChatFileType, ChatImage, ChatLibraryItem, ChatLibraryLink, ChatMessage, ChatMessageGroup, ChatViewer } from '../types/chat.types'
import { formatChatClock, isOutgoingMessage } from '../utils/chat.utils'
import { linkDisplayMeta, splitTextWithLinks } from '../utils/chatLinks'

function studentDirectTitle(peerDisplayName: string | null) {
  const name = peerDisplayName?.trim()
  if (!name) return 'Cô/thầy'
  const stripped = name.replace(/^(cô\/thầy|cô|thầy)\s+/i, '').trim()
  return stripped ? `Cô/thầy ${stripped}` : 'Cô/thầy'
}

export function mapConversationDto(dto: ChatConversationDto, viewer: ChatViewer): ChatConversation {
  const isClass = dto.kind === 'Class'
  const name = isClass
    ? 'Cả lớp'
    : viewer === 'student'
      ? studentDirectTitle(dto.peerDisplayName)
      : dto.peerDisplayName ?? 'Học sinh'
  return {
    id: dto.conversationId,
    kind: isClass ? 'class' : 'direct',
    name,
    tag: isClass
      ? { text: 'Lớp', tone: 'violet' }
      : { text: '1-1', tone: 'blue' },
    preview: dto.lastMessagePreview ?? 'Chưa có tin nhắn',
    time: dto.lastMessageAt ? formatChatClock(new Date(dto.lastMessageAt)) : '',
    unread: dto.unreadCount,
    studentId: dto.peerStudentId ?? undefined,
    memberCount: dto.memberCount ?? undefined,
    canSend: dto.canSend,
    lastSequence: dto.lastSequence,
    lastMessageAt: dto.lastMessageAt,
    classId: dto.classId,
    peerUserId: dto.peerUserId ?? undefined,
    peerAvatarUrl: dto.peerAvatarUrl || undefined,
    messages: [],
  }
}

export function mapMessageDto(dto: ChatMessageDto): ChatMessage {
  const attachments = dto.attachments ?? []
  const images = attachments.filter(item => item.mediaKind === 'Image').map(mapImage)
  const audio = attachments.filter(item => item.mediaKind === 'Audio').map(mapAudio)
  const files = attachments
    .filter(item => item.mediaKind !== 'Image' && item.mediaKind !== 'Audio')
    .map(mapFile)
  return {
    id: dto.messageId,
    senderUserId: dto.senderUserId,
    clientMessageId: dto.clientMessageId,
    senderName: dto.senderDisplayName,
    senderRole: dto.senderRole === 'Teacher' ? 'teacher' : 'student',
    text: dto.isRetracted ? '' : dto.text ?? '',
    time: formatChatClock(new Date(dto.sentAt)),
    sentAt: dto.sentAt,
    sequence: dto.sequence,
    images: images.length > 0 ? images : undefined,
    files: files.length > 0 ? files : undefined,
    audio: audio.length > 0 ? audio : undefined,
    file: files[0],
    isRetracted: dto.isRetracted,
    replyPreview: dto.replyPreview ?? null,
    reactions: dto.reactions,
    capabilities: dto.capabilities,
    isPinned: dto.isPinned,
  }
}

export function formatChatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`
}

function mapImage(dto: ChatAttachmentDto): ChatImage {
  return {
    attachmentId: dto.attachmentId,
    conversationId: dto.conversationId,
    name: dto.originalFileName,
    contentType: dto.contentType,
  }
}

function mapAudio(dto: ChatAttachmentDto): ChatAudio {
  return {
    attachmentId: dto.attachmentId,
    conversationId: dto.conversationId,
    name: dto.originalFileName,
    contentType: dto.contentType,
    durationMs: dto.durationMs,
  }
}

function mapFile(dto: ChatAttachmentDto): ChatFile {
  return {
    attachmentId: dto.attachmentId,
    conversationId: dto.conversationId,
    name: dto.originalFileName,
    size: formatChatFileSize(dto.sizeBytes),
    sizeBytes: dto.sizeBytes,
    type: chatFileBadge(dto.originalFileName),
    mediaKind: dto.mediaKind === 'Archive' ? 'Archive' : 'Document',
    contentType: dto.contentType,
  }
}

export function chatFileBadge(fileName: string): ChatFileType {
  const extension = fileName.split('.').at(-1)?.toLowerCase()
  if (extension === 'pdf') return 'pdf'
  if (extension === 'xlsx' || extension === 'xls') return 'xls'
  if (extension === 'pptx' || extension === 'ppt') return 'ppt'
  if (extension === 'txt') return 'txt'
  if (extension === 'zip') return 'zip'
  if (extension === 'rar') return 'rar'
  if (extension === 'webm' || extension === 'ogg' || extension === 'oga' || extension === 'mp4' || extension === 'm4a') {
    return 'audio'
  }
  return 'doc'
}

export function groupMessages(messages: ChatMessage[]): ChatMessageGroup[] {
  const groups: ChatMessageGroup[] = []
  for (const item of messages) {
    const date = formatChatDate(item.sentAt)
    const last = groups.at(-1)
    if (!last || last.date !== date) {
      groups.push({ date, items: [item] })
    } else {
      last.items.push(item)
    }
  }
  return groups
}

export function mergeMessagesByClientId(messages: ChatMessage[]): ChatMessage[] {
  const seen = new Map<string, ChatMessage>()
  for (const item of messages) {
    const key = item.clientMessageId ?? item.id
    const existing = seen.get(key)
    if (!existing || (existing.pending && !item.pending)) {
      seen.set(key, item)
    }
  }
  return [...seen.values()].sort((left, right) => (left.sequence ?? 0) - (right.sequence ?? 0))
}

export function mergeMessageDtos(items: ChatMessageDto[]): ChatMessageDto[] {
  const byClient = new Map<string, ChatMessageDto>()
  const byMessage = new Map<string, ChatMessageDto>()
  const isOptimistic = (item: ChatMessageDto) => Boolean(item.clientMessageId) && item.messageId === item.clientMessageId

  const store = (item: ChatMessageDto) => {
    if (item.clientMessageId) byClient.set(item.clientMessageId, item)
    if (item.messageId) byMessage.set(item.messageId, item)
  }

  for (const item of items) {
    const existing = (item.messageId ? byMessage.get(item.messageId) : undefined)
      ?? (item.clientMessageId ? byClient.get(item.clientMessageId) : undefined)
    if (!existing) {
      store(item)
      continue
    }
    if (isOptimistic(item) && !isOptimistic(existing)) continue
    if (existing.clientMessageId) byClient.delete(existing.clientMessageId)
    if (existing.messageId) byMessage.delete(existing.messageId)
    store(item)
  }

  const unique = new Map<string, ChatMessageDto>()
  for (const item of [...byMessage.values(), ...byClient.values()]) {
    unique.set(item.messageId || item.clientMessageId, item)
  }
  return [...unique.values()].sort((left, right) => left.sequence - right.sequence)
}

export function createOptimisticMessage(input: {
  clientMessageId: string
  text: string
  currentUserId: string
  senderName: string
  viewer: ChatViewer
  images?: ChatImage[]
  files?: ChatFile[]
}): ChatMessage {
  const now = new Date()
  return {
    id: input.clientMessageId,
    senderUserId: input.currentUserId,
    clientMessageId: input.clientMessageId,
    senderName: input.senderName,
    senderRole: input.viewer,
    text: input.text,
    time: formatChatClock(now),
    sentAt: now.toISOString(),
    pending: true,
    sequence: Number.MAX_SAFE_INTEGER,
    images: input.images,
    files: input.files,
    file: input.files?.[0],
  }
}

export function messageDirection(
  viewer: ChatViewer,
  senderRole: 'teacher' | 'student',
  senderName: string,
  currentStudentName = '',
  senderUserId?: string,
  currentUserId?: string,
) {
  return isOutgoingMessage(viewer, senderRole, senderName, currentStudentName, senderUserId, currentUserId)
    ? 'out'
    : 'in'
}

function formatChatDate(iso?: string) {
  if (!iso) return 'Hôm nay'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Hôm nay'
  return date.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  })
}

export function formatMediaDayLabel(iso?: string) {
  if (!iso) return 'Khác'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Khác'
  return `Ngày ${date.getDate()} Tháng ${date.getMonth() + 1}`
}

export function mediaDayKey(iso?: string) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function mapAttachmentListItem(dto: ChatAttachmentListItemDto): ChatLibraryItem {
  const isImage = dto.mediaKind === 'Image'
  return {
    attachmentId: dto.attachmentId,
    conversationId: dto.conversationId,
    name: dto.originalFileName,
    mediaKind: isImage ? 'Image' : dto.mediaKind === 'Archive' ? 'Archive' : 'Document',
    contentType: dto.contentType,
    size: formatChatFileSize(dto.sizeBytes),
    sizeBytes: dto.sizeBytes,
    type: isImage ? undefined : chatFileBadge(dto.originalFileName),
    senderName: dto.senderDisplayName,
    sentAt: dto.sentAt,
    sequence: dto.sequence,
  }
}

export function mapChatLinkListItem(dto: ChatMessageLinkDto): ChatLibraryLink {
  return {
    messageLinkId: dto.messageLinkId,
    messageId: dto.messageId,
    url: dto.url,
    title: dto.title,
    host: dto.host,
    senderName: dto.senderDisplayName,
    sentAt: dto.sentAt,
    sequence: dto.sequence,
  }
}

export function collectLoadedLibrary(conversation: ChatConversation): {
  images: ChatLibraryItem[]
  files: ChatLibraryItem[]
  links: ChatLibraryLink[]
} {
  const images: ChatLibraryItem[] = []
  const files: ChatLibraryItem[] = []
  const links: ChatLibraryLink[] = []
  for (const group of [...conversation.messages].reverse()) {
    for (const message of [...group.items].reverse()) {
      if (message.isRetracted) continue
      for (const image of [...(message.images ?? [])].reverse()) {
        images.push({
          attachmentId: image.attachmentId,
          conversationId: image.conversationId,
          name: image.name,
          mediaKind: 'Image',
          contentType: image.contentType,
          size: '',
          sizeBytes: 0,
          senderName: message.senderName,
          sentAt: message.sentAt ?? '',
          sequence: message.sequence ?? 0,
        })
      }
      for (const file of [...(message.files ?? [])].reverse()) {
        files.push({
          attachmentId: file.attachmentId,
          conversationId: file.conversationId,
          name: file.name,
          mediaKind: file.mediaKind,
          contentType: file.contentType,
          size: file.size,
          sizeBytes: file.sizeBytes,
          type: file.type,
          senderName: message.senderName,
          sentAt: message.sentAt ?? '',
          sequence: message.sequence ?? 0,
        })
      }
      for (const segment of splitTextWithLinks(message.text)
        .filter((part): part is { type: 'link'; value: string } => part.type === 'link')
        .reverse()) {
        const meta = linkDisplayMeta(segment.value)
        links.push({
          messageLinkId: `${message.id}:${segment.value}`,
          messageId: message.id,
          url: segment.value,
          title: meta.title,
          host: meta.host,
          senderName: message.senderName,
          sentAt: message.sentAt ?? '',
          sequence: message.sequence ?? 0,
        })
      }
    }
  }
  return { images, files, links }
}

export function resolveLibraryPreviewGroup<T>(input: {
  queryItems?: T[]
  hasMore?: boolean
  isPending: boolean
  isError: boolean
  fallback: T[]
  limit: number
}): { items: T[]; showAll: boolean; settled: boolean } {
  const fallbackItems = input.fallback.slice(0, input.limit)
  if (!input.isPending && input.queryItems) {
    return {
      items: input.queryItems,
      showAll: input.queryItems.length > 0 || input.hasMore === true,
      settled: true,
    }
  }
  if (input.isPending) {
    return {
      items: fallbackItems,
      showAll: fallbackItems.length > 0,
      settled: false,
    }
  }
  return {
    items: fallbackItems,
    showAll: fallbackItems.length > 0,
    settled: Boolean(input.isError) || !input.isPending,
  }
}
