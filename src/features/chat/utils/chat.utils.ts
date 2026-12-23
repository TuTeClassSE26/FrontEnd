import type { ChatContentPartDto } from '../types/chat.api'
import type { ChatConversation, ChatPendingMention, ChatViewer, ChatMentionCandidate } from '../types/chat.types'

const AVATAR_COLORS = ['#5b7cfa', '#e85d75', '#2f8f6b', '#f59e0b', '#8b5cf6', '#06b6d4']

export function chatInitials(name: string) {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

export function chatAvatarColor(id: string) {
  let sum = 0
  for (let index = 0; index < id.length; index += 1) sum += id.charCodeAt(index)
  return AVATAR_COLORS[sum % AVATAR_COLORS.length]
}

export function formatChatClock(date = new Date()) {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

export function isOutgoingMessage(
  viewer: ChatViewer,
  senderRole: 'teacher' | 'student',
  senderName: string,
  currentStudentName: string,
  senderUserId?: string,
  currentUserId?: string,
) {
  if (senderUserId && currentUserId) return senderUserId === currentUserId
  if (viewer === 'teacher') return senderRole === 'teacher'
  return senderName === currentStudentName
}

export function filterConversations(
  conversations: ChatConversation[],
  search: string,
  unreadOnly: boolean,
) {
  const query = search.trim().toLowerCase()
  return conversations.filter(conversation => {
    if (unreadOnly && conversation.unread <= 0) return false
    if (!query) return true
    return conversation.name.toLowerCase().includes(query) || conversation.preview.toLowerCase().includes(query)
  })
}

function conversationActivityTime(conversation: ChatConversation) {
  if (!conversation.lastMessageAt) return 0
  const value = Date.parse(conversation.lastMessageAt)
  return Number.isNaN(value) ? 0 : value
}

// Lớp luôn ở đầu; các hội thoại còn lại theo tin nhắn mới nhất, chưa có tin nhắn thì xuống cuối (theo tên).
export function sortConversations(conversations: ChatConversation[]) {
  return [...conversations].sort((left, right) => {
    if (left.kind === 'class' && right.kind !== 'class') return -1
    if (right.kind === 'class' && left.kind !== 'class') return 1

    const timeDiff = conversationActivityTime(right) - conversationActivityTime(left)
    if (timeDiff !== 0) return timeDiff

    const sequenceDiff = (right.lastSequence ?? 0) - (left.lastSequence ?? 0)
    if (sequenceDiff !== 0) return sequenceDiff

    return left.name.localeCompare(right.name, 'vi')
  })
}

export function pickLatestConversation(conversations: ChatConversation[]) {
  if (conversations.length === 0) return null
  return conversations.reduce((latest, current) => {
    const latestSequence = latest.lastSequence ?? 0
    const currentSequence = current.lastSequence ?? 0
    if (currentSequence > latestSequence) return current
    if (currentSequence < latestSequence) return latest

    const latestAt = latest.lastMessageAt ?? ''
    const currentAt = current.lastMessageAt ?? ''
    if (currentAt > latestAt) return current
    if (currentAt < latestAt) return latest

    if (current.kind === 'class' && latest.kind !== 'class') return current
    return latest
  })
}

// Vào trang trao đổi thì mặc định mở đoạn chat cả lớp; lớp chưa có kênh lớp thì lấy hội thoại mới nhất.
export function pickDefaultConversation(conversations: ChatConversation[]) {
  return conversations.find(conversation => conversation.kind === 'class')
    ?? pickLatestConversation(conversations)
}

export function findRoomByClassName<T extends { className: string }>(
  rooms: T[],
  className: string | null | undefined,
): T | undefined {
  if (!className) return undefined
  const needle = className.trim().toLowerCase()
  return rooms.find(room => room.className.trim().toLowerCase() === needle)
}

export function buildChatContentParts(text: string, mentions: ChatPendingMention[]): ChatContentPartDto[] {
  if (mentions.length === 0) {
    return text ? [{ type: 'text', text }] : []
  }

  const parts: ChatContentPartDto[] = []
  let remaining = text
  for (const mention of mentions) {
    const token = `@${mention.displayName}`
    const index = remaining.indexOf(token)
    if (index < 0) continue
    if (index > 0) parts.push({ type: 'text', text: remaining.slice(0, index) })
    parts.push(mention.mentionAll ? { type: 'mentionAll' } : { type: 'mention', userId: mention.userId })
    remaining = remaining.slice(index + token.length)
  }
  if (remaining) parts.push({ type: 'text', text: remaining })
  return parts
}

export const CHAT_MENTION_ALL_CANDIDATE: ChatMentionCandidate = {
  userId: '__all__',
  displayName: 'Tất cả',
  role: 'everyone',
  mentionAll: true,
}

export function shouldShowMentionAll(query: string) {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return 'tất cả'.includes(needle) || 'tat ca'.includes(needle) || 'all'.startsWith(needle)
}

export function mergeMentionCandidates(
  items: ChatMentionCandidate[],
  mentionAllEnabled: boolean,
  query: string,
) {
  if (!mentionAllEnabled || !shouldShowMentionAll(query)) return items
  if (items.some(item => item.mentionAll)) return items
  return [CHAT_MENTION_ALL_CANDIDATE, ...items]
}

export function shouldClearOlderLoading(requestConversationId: string, activeConversationId: string | null) {
  return requestConversationId === activeConversationId
}

export const CHAT_REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '😡'] as const
export const CHAT_COMPOSER_EMOJIS = [
  '😀', '😃', '😄', '😁', '😅', '😂', '😊', '😍', '🤔', '👍', '❤️', '🔥', '🎉', '🙏', '😭', '😎',
] as const
export const MAX_VOICE_SECONDS = 300
