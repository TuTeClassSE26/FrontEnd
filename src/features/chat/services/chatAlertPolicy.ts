import { isStudentAttemptPath } from '@/shared/constants/routes'
import type { ChatConversationDto, ChatMessageDto } from '../types/chat.api'

export interface ChatAlertContext {
  visible: boolean
  focused: boolean
  doNotDisturb: boolean
  recording: boolean
  audioPlaying: boolean
  pathname: string
  activeConversationId: string | null
  nearBottom: boolean
}

export function isChatAlertBlocked(context: ChatAlertContext) {
  return context.recording
    || context.audioPlaying
    || isStudentAttemptPath(context.pathname)
}

export function shouldToastForConversation(
  conversationId: string,
  context: ChatAlertContext,
) {
  if (!context.visible || !context.focused) return false
  if (isChatAlertBlocked(context)) return false
  if (context.doNotDisturb) return false
  if (context.activeConversationId === conversationId) return false
  return true
}

export function isImportantEligible(
  kind: ChatConversationDto['kind'] | undefined,
  messages: ChatMessageDto[],
  currentUserId: string,
  replyAuthors: Map<string, string>,
) {
  if (kind === 'Direct') return true
  return messages.some(message =>
    isIncomingMessage(message, currentUserId)
    && (
      message.senderRole === 'Teacher'
      || mentionsUser(message, currentUserId)
      || isReplyToMe(message, currentUserId, replyAuthors)
    ),
  )
}

export function incomingMessages(messages: ChatMessageDto[], currentUserId: string) {
  return messages.filter(message => isIncomingMessage(message, currentUserId))
}

export function isIncomingMessage(message: ChatMessageDto, currentUserId: string) {
  return message.senderUserId !== currentUserId && message.kind === 'User' && !message.isRetracted
}

export function mentionsUser(message: ChatMessageDto, currentUserId: string) {
  return (message.contentParts ?? []).some(part => {
    const type = part.type?.toLowerCase()
    if (type === 'mentionall') return true
    return type === 'mention' && part.userId === currentUserId
  })
}

export function isReplyToMe(
  message: ChatMessageDto,
  currentUserId: string,
  replyAuthors: Map<string, string>,
) {
  const replyId = message.replyPreview?.messageId
  if (!replyId) return false
  return replyAuthors.get(replyId) === currentUserId
}

export function buildToastPreview(
  conversation: ChatConversationDto,
  messages: ChatMessageDto[],
  className: string,
) {
  const count = messages.length
  const media = mediaPreview(messages)
  if (media && count === 1) {
    return {
      title: toastTitle(conversation, className),
      description: media,
    }
  }
  if (count > 1 && conversation.kind === 'Class') {
    return {
      title: className || 'Tin nhắn mới',
      description: `Có ${count} tin nhắn mới trong ${className || 'lớp'}`,
    }
  }
  return {
    title: toastTitle(conversation, className),
    description: 'Bạn có tin nhắn mới',
  }
}

export function formatUnreadBadge(total: number) {
  if (total <= 0) return undefined
  return total > 99 ? '99+' : String(total)
}

function toastTitle(conversation: ChatConversationDto, className: string) {
  if (conversation.kind === 'Direct') {
    return conversation.peerDisplayName?.trim() || 'Tin nhắn mới'
  }
  return className || 'Tin nhắn mới'
}

function mediaPreview(messages: ChatMessageDto[]) {
  if (messages.length !== 1) return null
  const attachments = messages[0]?.attachments ?? []
  if (attachments.some(item => item.mediaKind === 'Audio')) return 'Đã gửi ghi âm'
  if (attachments.some(item => item.mediaKind === 'Image')) return 'Đã gửi ảnh'
  if (attachments.length > 0) return 'Đã gửi tài liệu'
  return null
}
