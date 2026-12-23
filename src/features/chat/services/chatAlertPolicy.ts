import { isStudentAttemptPath, ROUTES } from '@/shared/constants/routes'
import type { ChatConversationDto, ChatMessageDto } from '../types/chat.api'

export interface ChatAlertContext {
  visible: boolean
  focused: boolean
  doNotDisturb: boolean
  recording: boolean
  audioPlaying: boolean
  pathname: string
  activeConversationId: string | null
  activeClassId: string | null
  nearBottom: boolean
}

export function isChatAlertBlocked(context: ChatAlertContext) {
  return context.recording
    || context.audioPlaying
    || isStudentAttemptPath(context.pathname)
}

export function isChatPagePath(pathname: string) {
  return pathname === ROUTES.teacherChat
    || pathname === ROUTES.studentChat
    || pathname.startsWith(`${ROUTES.teacherChat}/`)
    || pathname.startsWith(`${ROUTES.studentChat}/`)
}

export function shouldToastForConversation(
  conversationId: string,
  context: ChatAlertContext,
  classId?: string | null,
) {
  // Cửa sổ đang hiện (kể cả không focus, ví dụ xếp cạnh nhau) vẫn phải báo; chỉ tab ẩn mới bỏ qua.
  if (!context.visible) return false
  if (isChatAlertBlocked(context)) return false
  if (context.doNotDisturb) return false
  if (context.activeConversationId === conversationId) return false
  // Đang xem đúng lớp đó trong trang trao đổi thì danh sách đã báo chưa đọc; lớp khác vẫn phải báo.
  if (classId && isChatPagePath(context.pathname) && classId === context.activeClassId) return false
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

export interface ChatToastSource {
  conversation: ChatConversationDto
  messages: ChatMessageDto[]
  className: string
}

function senderNames(messages: ChatMessageDto[], conversation: ChatConversationDto) {
  const names = [...new Set(messages.map(message => message.senderDisplayName?.trim()).filter(Boolean))] as string[]
  if (names.length > 0) return names
  return [conversation.peerDisplayName?.trim() || 'Người dùng khác']
}

function joinNames(names: string[]) {
  if (names.length <= 2) return names.join(' và ')
  return `${names[0]}, ${names[1]} và ${names.length - 2} người khác`
}

export function describeToastSource(source: ChatToastSource) {
  const names = senderNames(source.messages, source.conversation)
  return source.conversation.kind === 'Direct'
    ? `${joinNames(names)} đã nhắn riêng cho bạn`
    : `${joinNames(names)} đã nhắn trong lớp`
}

// Gộp các nguồn cùng một lớp thành một câu: người nhắn chung và người nhắn riêng nối bằng "; ".
function describeClassGroup(sources: ChatToastSource[]) {
  const names = (kind: ChatConversationDto['kind']) => [...new Set(
    sources
      .filter(source => source.conversation.kind === kind)
      .flatMap(source => senderNames(source.messages, source.conversation)),
  )]
  const parts: string[] = []
  const group = names('Class')
  const direct = names('Direct')
  if (group.length > 0) parts.push(`${joinNames(group)} đã nhắn trong lớp`)
  if (direct.length > 0) parts.push(`${joinNames(direct)} đã nhắn riêng cho bạn`)
  return parts.join('; ')
}

const TOAST_MAX_LINES = 3

// Một lớp: tiêu đề là tên lớp, dòng dưới nói ai nhắn (chung/riêng, một hay nhiều người).
// Nhiều lớp cùng lúc: một thông báo, mỗi lớp một dòng.
export function buildMergedToast(sources: ChatToastSource[]) {
  const byClass = new Map<string, ChatToastSource[]>()
  for (const source of sources) {
    const key = source.conversation.classId || source.className
    byClass.set(key, [...(byClass.get(key) ?? []), source])
  }
  const groups = [...byClass.values()]
  if (groups.length === 1) {
    return {
      message: groups[0][0].className || 'Tin nhắn mới',
      lines: [describeClassGroup(groups[0])],
    }
  }
  const lines = groups.slice(0, TOAST_MAX_LINES).map(group => {
    const name = group[0].className
    return name ? `${name}: ${describeClassGroup(group)}` : describeClassGroup(group)
  })
  if (groups.length > TOAST_MAX_LINES) lines.push(`và ${groups.length - TOAST_MAX_LINES} lớp khác`)
  return { message: `Tin nhắn mới ở ${groups.length} lớp`, lines }
}

export function formatUnreadBadge(total: number) {
  if (total <= 0) return undefined
  return total > 99 ? '99+' : String(total)
}
