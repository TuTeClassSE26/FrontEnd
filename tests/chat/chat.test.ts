import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createOptimisticMessage,
  mapConversationDto,
  mapMessageDto,
  mergeMessageDtos,
  mergeMessagesByClientId,
  messageDirection,
  resolveLibraryPreviewGroup,
} from '@/features/chat/services/chatMapper'
import { filterConversations, findRoomByClassName, pickDefaultConversation, pickLatestConversation, shouldClearOlderLoading, sortConversations, buildChatContentParts, mergeMentionCandidates } from '@/features/chat/utils/chat.utils'
import type { ChatConversation } from '@/features/chat/types/chat.types'
import type { ChatConversationDto, ChatMessageDto } from '@/features/chat/types/chat.api'
import {
  CURRENT_STUDENT_NAME,
  CURRENT_TEACHER_NAME,
  appendChatMessage,
  getChatWorkspace,
  markConversationRead,
  resetChatWorkspace,
  studentConversationsFor,
} from '@/mocks/chat/chatWorkspace.store'

describe('chat conversations', () => {
  beforeEach(() => {
    resetChatWorkspace()
  })

  it('keeps the class channel first and filters search/unread without mixing rooms', () => {
    const toan = findRoomByClassName(getChatWorkspace().rooms, 'Toán 9A')
    const web = findRoomByClassName(getChatWorkspace().rooms, 'Web Foundation K12')
    expect(toan).toBeTruthy()
    expect(sortConversations(toan!.conversations)[0]?.kind).toBe('class')
    expect(filterConversations(toan!.conversations, 'lan', false).map(item => item.id)).toContain('lan')
    expect(filterConversations(toan!.conversations, '', true).every(item => item.unread > 0)).toBe(true)
    expect(web?.conversations.some(item => item.id === 'lan')).toBe(false)
  })

  it('maps in/out bubbles for teacher and student viewers', () => {
    expect(messageDirection('teacher', 'teacher', CURRENT_TEACHER_NAME)).toBe('out')
    expect(messageDirection('teacher', 'student', CURRENT_STUDENT_NAME)).toBe('in')
    expect(messageDirection('student', 'student', CURRENT_STUDENT_NAME, CURRENT_STUDENT_NAME)).toBe('out')
    expect(messageDirection('student', 'teacher', CURRENT_TEACHER_NAME, CURRENT_STUDENT_NAME)).toBe('in')
    expect(messageDirection('student', 'student', 'Minh Trần', CURRENT_STUDENT_NAME)).toBe('in')
  })

  it('sends a local message, clears unread, and keeps the student view to class + teacher DM', () => {
    markConversationRead('Toán 9A', 'lan')
    const sent = appendChatMessage('Toán 9A', 'lan', CURRENT_TEACHER_NAME, 'teacher', 'Cô đã xem bài em.')
    const direct = sent.rooms.find(room => room.className === 'Toán 9A')?.conversations.find(item => item.id === 'lan')
    expect(direct?.unread).toBe(0)
    expect(direct?.preview).toBe('Cô đã xem bài em.')
    expect(direct?.messages.at(-1)?.items.at(-1)?.text).toBe('Cô đã xem bài em.')

    const studentView = studentConversationsFor(sent.rooms.find(room => room.className === 'Toán 9A')!)
    expect(studentView.map(item => item.kind)).toEqual(['class', 'direct'])
    expect(studentView[1]?.name).toBe('Cô/thầy Nguyễn Lan')
    expect(studentView.some(item => item.name === 'Minh Trần')).toBe(false)
  })

  it('picks the conversation with the highest lastSequence and prefers class on a full tie', () => {
    const classRoom: ChatConversation = {
      id: 'class',
      kind: 'class',
      name: 'Cả lớp',
      tag: { text: 'Lớp', tone: 'violet' },
      preview: '',
      time: '',
      unread: 0,
      lastSequence: 2,
      lastMessageAt: '2026-09-15T03:00:00.000Z',
      messages: [],
    }
    const olderDirect: ChatConversation = {
      ...classRoom,
      id: 'old',
      kind: 'direct',
      name: 'Lan',
      tag: { text: '1-1', tone: 'blue' },
      lastSequence: 4,
      lastMessageAt: '2026-09-15T02:00:00.000Z',
    }
    const newestDirect: ChatConversation = {
      ...olderDirect,
      id: 'new',
      name: 'Minh',
      lastSequence: 9,
      lastMessageAt: '2026-09-15T04:00:00.000Z',
    }

    expect(pickLatestConversation([classRoom, olderDirect, newestDirect])?.id).toBe('new')
    expect(pickLatestConversation([
      classRoom,
      { ...olderDirect, lastSequence: 2, lastMessageAt: classRoom.lastMessageAt },
    ])?.id).toBe('class')
    expect(pickLatestConversation([])).toBeNull()
    expect(pickDefaultConversation([olderDirect, newestDirect, classRoom])?.id).toBe('class')
    expect(pickDefaultConversation([olderDirect, newestDirect])?.id).toBe('new')
  })

  it('builds mentionAll parts and prepends the class-wide candidate', () => {
    expect(buildChatContentParts('@Tất cả họp nhé', [{ userId: '__all__', displayName: 'Tất cả', mentionAll: true }])).toEqual([
      { type: 'mentionAll' },
      { type: 'text', text: ' họp nhé' },
    ])
    const merged = mergeMentionCandidates(
      [{ userId: 'u1', displayName: 'Minh', role: 'Student' }],
      true,
      '',
    )
    expect(merged[0]?.mentionAll).toBe(true)
    expect(merged[0]?.displayName).toBe('Tất cả')
    expect(mergeMentionCandidates([{ userId: 'u1', displayName: 'Minh', role: 'Student' }], false, '').map(item => item.userId)).toEqual(['u1'])
  })
})

describe('chat DTO mapper', () => {
  const classDto: ChatConversationDto = {
    conversationId: '11111111-1111-1111-1111-111111111111',
    classId: '22222222-2222-2222-2222-222222222222',
    kind: 'Class',
    status: 'Open',
    accessState: 'Active',
    canSend: true,
    canRead: true,
    unreadCount: 2,
    lastSequence: 9,
    lastMessagePreview: 'Chào lớp',
    lastMessageAt: '2026-09-15T03:00:00.000Z',
    peerUserId: null,
    peerDisplayName: null,
    peerAvatarUrl: null,
    peerStudentId: null,
    memberCount: 4,
  }

  it('maps class and direct summaries without GPA overlay', () => {
    const classRoom = mapConversationDto(classDto, 'teacher')
    expect(classRoom.kind).toBe('class')
    expect(classRoom.name).toBe('Cả lớp')
    expect(classRoom.unread).toBe(2)
    expect(classRoom.canSend).toBe(true)
    expect(classRoom.lastMessageAt).toBe('2026-09-15T03:00:00.000Z')
    expect(classRoom.stats).toBeUndefined()

    const direct = mapConversationDto({
      ...classDto,
      conversationId: '33333333-3333-3333-3333-333333333333',
      kind: 'Direct',
      peerDisplayName: 'Lan Nguyễn',
      peerAvatarUrl: '/uploads/avatars/lan.png',
      peerStudentId: '44444444-4444-4444-4444-444444444444',
      memberCount: null,
    }, 'teacher')
    expect(direct.kind).toBe('direct')
    expect(direct.name).toBe('Lan Nguyễn')
    expect(direct.studentId).toBe('44444444-4444-4444-4444-444444444444')
    expect(direct.peerAvatarUrl).toBe('/uploads/avatars/lan.png')
    expect(classRoom.peerAvatarUrl).toBeUndefined()

    const studentDirect = mapConversationDto({
      ...classDto,
      conversationId: '33333333-3333-3333-3333-333333333333',
      kind: 'Direct',
      peerDisplayName: 'Cô Lan',
      memberCount: null,
    }, 'student')
    expect(studentDirect.name).toBe('Cô/thầy Lan')
  })

  it('does not duplicate optimistic and confirmed messages with the same clientMessageId', () => {
    const clientMessageId = '55555555-5555-5555-5555-555555555555'
    const optimistic = createOptimisticMessage({
      clientMessageId,
      text: 'Xin chào',
      currentUserId: 'u1',
      senderName: 'Cô Lan',
      viewer: 'teacher',
    })
    const confirmed = mapMessageDto({
      messageId: '66666666-6666-6666-6666-666666666666',
      conversationId: classDto.conversationId,
      sequence: 10,
      senderUserId: 'u1',
      senderDisplayName: 'Cô Lan',
      senderRole: 'Teacher',
      clientMessageId,
      text: 'Xin chào',
      kind: 'User',
      sentAt: '2026-09-15T03:01:00.000Z',
    })
    const merged = mergeMessagesByClientId([optimistic, confirmed])
    expect(merged).toHaveLength(1)
    expect(merged[0]?.id).toBe(confirmed.id)
    expect(merged[0]?.pending).toBeUndefined()

    const dtoOptimistic: ChatMessageDto = {
      messageId: clientMessageId,
      conversationId: classDto.conversationId,
      sequence: Number.MAX_SAFE_INTEGER,
      senderUserId: 'u1',
      senderDisplayName: 'Cô Lan',
      senderRole: 'Teacher',
      clientMessageId,
      text: 'Xin chào',
      kind: 'User',
      sentAt: '2026-09-15T03:01:00.000Z',
    }
    expect(mergeMessageDtos([dtoOptimistic, {
      ...dtoOptimistic,
      messageId: confirmed.id,
      sequence: 10,
    }])).toHaveLength(1)
    const recalled = mergeMessageDtos([
      { ...dtoOptimistic, messageId: confirmed.id, sequence: 10, isRetracted: false },
      { ...dtoOptimistic, messageId: confirmed.id, sequence: 10, isRetracted: true, text: null },
    ])
    expect(recalled).toHaveLength(1)
    expect(recalled[0]?.isRetracted).toBe(true)
  })

  it('maps image attachments inline and documents/archives as files', () => {
    const mapped = mapMessageDto({
      messageId: '66666666-6666-6666-6666-666666666666',
      conversationId: classDto.conversationId,
      sequence: 11,
      senderUserId: 'u1',
      senderDisplayName: 'Cô Lan',
      senderRole: 'Teacher',
      clientMessageId: '77777777-7777-7777-7777-777777777777',
      text: '',
      kind: 'User',
      sentAt: '2026-09-16T03:01:00.000Z',
      attachments: [
        {
          attachmentId: '88888888-8888-8888-8888-888888888888',
          conversationId: classDto.conversationId,
          messageId: '66666666-6666-6666-6666-666666666666',
          originalFileName: 'photo.png',
          mediaKind: 'Image',
          contentType: 'image/png',
          sizeBytes: 1200,
          width: 32,
          height: 16,
          status: 'Attached',
        },
        {
          attachmentId: '99999999-9999-9999-9999-999999999999',
          conversationId: classDto.conversationId,
          messageId: '66666666-6666-6666-6666-666666666666',
          originalFileName: 'notes.zip',
          mediaKind: 'Archive',
          contentType: 'application/zip',
          sizeBytes: 2048,
          width: null,
          height: null,
          status: 'Attached',
        },
      ],
    })
    expect(mapped.images).toHaveLength(1)
    expect(mapped.images?.[0]?.name).toBe('photo.png')
    expect(mapped.files).toHaveLength(1)
    expect(mapped.files?.[0]?.type).toBe('zip')
    expect(mapped.file?.name).toBe('notes.zip')
  })
})

describe('chat links', () => {
  it('splits http(s) urls and ignores javascript schemes', async () => {
    const { splitTextWithLinks, isSafeHttpUrl, pinPreviewLabel } = await import('@/features/chat/utils/chatLinks')
    expect(splitTextWithLinks('Xem https://example.com/a và http://tute.local/b')).toEqual([
      { type: 'text', value: 'Xem ' },
      { type: 'link', value: 'https://example.com/a' },
      { type: 'text', value: ' và ' },
      { type: 'link', value: 'http://tute.local/b' },
    ])
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeHttpUrl('https://ok.example')).toBe(true)
    expect(pinPreviewLabel({ mediaLabel: 'Link', preview: 'https://ok.example' })).toBe('Link · https://ok.example')
  })

  it('builds title and host from the url path without fetching og', async () => {
    const { linkDisplayMeta, formatLinkShortDate } = await import('@/features/chat/utils/chatLinks')
    expect(linkDisplayMeta('https://drive.google.com/file/Usecase_Diagram_Student.drawio')).toEqual({
      title: 'Usecase_Diagram_Student.drawio',
      host: 'drive.google.com',
    })
    expect(linkDisplayMeta('https://ok.example')).toEqual({ title: 'ok.example', host: 'ok.example' })
    expect(formatLinkShortDate('2026-08-27T10:00:00.000Z')).toMatch(/^\d{2}\/\d{2}$/)
  })
})

describe('chat in-app alerts', () => {
  it('formats dock badge and applies important/dnd rules', async () => {
    const {
      formatUnreadBadge,
      isImportantEligible,
      shouldToastForConversation,
    } = await import('@/features/chat/services/chatAlertPolicy')
    expect(formatUnreadBadge(0)).toBeUndefined()
    expect(formatUnreadBadge(12)).toBe('12')
    expect(formatUnreadBadge(120)).toBe('99+')

    const teacherMessage = {
      messageId: 'm1',
      conversationId: 'c1',
      sequence: 2,
      senderUserId: 'teacher',
      senderDisplayName: 'Cô',
      senderRole: 'Teacher',
      clientMessageId: 'x',
      text: 'xin chào',
      kind: 'User',
      sentAt: '2026-09-16T00:00:00.000Z',
    }
    const studentMessage = { ...teacherMessage, senderUserId: 'peer', senderRole: 'Student' }
    expect(isImportantEligible('Class', [studentMessage], 'me', new Map())).toBe(false)
    expect(isImportantEligible('Class', [teacherMessage], 'me', new Map())).toBe(true)
    expect(isImportantEligible('Direct', [studentMessage], 'me', new Map())).toBe(true)
    expect(isImportantEligible('Class', [{
      ...studentMessage,
      contentParts: [{ type: 'mentionAll' }],
    }], 'me', new Map())).toBe(true)

    const context = {
      visible: true,
      focused: true,
      doNotDisturb: false,
      recording: false,
      audioPlaying: false,
      pathname: '/teacher/dashboard',
      activeConversationId: null,
      activeClassId: null,
      nearBottom: true,
    }
    expect(shouldToastForConversation('c2', context)).toBe(true)
    expect(shouldToastForConversation('c1', { ...context, activeConversationId: 'c1' })).toBe(false)
    const onChat = { ...context, pathname: '/teacher/chat', activeClassId: 'classA' }
    expect(shouldToastForConversation('c2', onChat, 'classA')).toBe(false)
    expect(shouldToastForConversation('c2', onChat, 'classB')).toBe(true)
    expect(shouldToastForConversation('c2', { ...onChat, pathname: '/student/chat' }, 'classA')).toBe(false)
    expect(shouldToastForConversation('c2', { ...context, activeClassId: 'classA' }, 'classA')).toBe(true)
    expect(shouldToastForConversation('c2', { ...context, doNotDisturb: true })).toBe(false)
    expect(shouldToastForConversation('c2', { ...context, pathname: '/student/assignments/a/attempts/b' })).toBe(false)
  })
})

describe('chat library preview groups', () => {
  it('keeps a loaded group visible while another query is still pending', () => {
    const images = resolveLibraryPreviewGroup({
      queryItems: [{ id: 'img' }],
      hasMore: false,
      isPending: false,
      isError: false,
      fallback: [{ id: 'fallback-img' }],
      limit: 8,
    })
    const links = resolveLibraryPreviewGroup({
      queryItems: undefined,
      isPending: true,
      isError: false,
      fallback: [{ id: 'fallback-link' }],
      limit: 3,
    })
    expect(images.items).toEqual([{ id: 'img' }])
    expect(images.settled).toBe(true)
    expect(links.items).toEqual([{ id: 'fallback-link' }])
    expect(links.settled).toBe(false)
  })

  it('uses same-conversation fallback while preview is pending and does not treat error as a shared empty library', () => {
    const pending = resolveLibraryPreviewGroup({
      isPending: true,
      isError: false,
      fallback: [{ id: 'from-messages' }, { id: 'extra' }],
      limit: 1,
    })
    const failed = resolveLibraryPreviewGroup({
      isPending: false,
      isError: true,
      fallback: [{ id: 'from-messages' }],
      limit: 8,
    })
    expect(pending.items).toEqual([{ id: 'from-messages' }])
    expect(pending.settled).toBe(false)
    expect(failed.items).toEqual([{ id: 'from-messages' }])
    expect(failed.settled).toBe(true)
  })
})

describe('chat load older guards', () => {
  it('does not clear loading state for a different conversation', () => {
    expect(shouldClearOlderLoading('room-a', 'room-a')).toBe(true)
    expect(shouldClearOlderLoading('room-a', 'room-b')).toBe(false)
    expect(shouldClearOlderLoading('room-a', null)).toBe(false)
  })
})

describe('chat merged toast', () => {
  const direct = (name: string, className = 'Hóa 12A', classId = 'a') => ({
    conversation: { kind: 'Direct', peerDisplayName: name, classId } as never,
    messages: [{ senderDisplayName: name }] as never,
    className,
  })
  const group = (name: string, className = 'Hóa 12A', classId = 'a') => ({
    conversation: { kind: 'Class', peerDisplayName: null, classId } as never,
    messages: [{ senderDisplayName: name }] as never,
    className,
  })

  it('titles with the class and says who wrote, in the class or privately', async () => {
    const { buildMergedToast } = await import('@/features/chat/services/chatAlertPolicy')
    expect(buildMergedToast([group('Lê Lâm')])).toEqual({ message: 'Hóa 12A', lines: ['Lê Lâm đã nhắn trong lớp'] })
    expect(buildMergedToast([direct('Lê Lâm')])).toEqual({ message: 'Hóa 12A', lines: ['Lê Lâm đã nhắn riêng cho bạn'] })
    expect(buildMergedToast([group('An'), group('Bình'), group('Chi')]).lines)
      .toEqual(['An, Bình và 1 người khác đã nhắn trong lớp'])
    expect(buildMergedToast([direct('An'), direct('Bình')]).lines).toEqual(['An và Bình đã nhắn riêng cho bạn'])
    expect(buildMergedToast([group('An'), direct('Bình')]).lines)
      .toEqual(['An đã nhắn trong lớp; Bình đã nhắn riêng cho bạn'])
  })

  it('merges several classes into one toast with a line per class', async () => {
    const { buildMergedToast } = await import('@/features/chat/services/chatAlertPolicy')
    const toast = buildMergedToast([
      group('An', 'Hóa 12A', 'a'), direct('Bình', 'Toán 9', 'b'), group('Chi', 'Lý 10', 'c'), group('Dũng', 'Sử 11', 'd'),
    ])
    expect(toast.message).toBe('Tin nhắn mới ở 4 lớp')
    expect(toast.lines).toEqual([
      'Hóa 12A: An đã nhắn trong lớp',
      'Toán 9: Bình đã nhắn riêng cho bạn',
      'Lý 10: Chi đã nhắn trong lớp',
      'và 1 lớp khác',
    ])
  })
})

describe('chat alert dispatcher', () => {
  it('alerts on the very first message of a conversation and coalesces a burst', async () => {
    vi.useFakeTimers()
    const dispatcher = await import('@/features/chat/services/chatAlertDispatcher')
    dispatcher.resetChatAlerts()
    const handler = vi.fn()
    dispatcher.setChatAlertFlushHandler(handler)
    dispatcher.markChatAlertBaseline()

    dispatcher.enqueueChatAlert({ conversationId: 'c1', latestSequence: 5, changeType: 'message-created' })
    dispatcher.enqueueChatAlert({ conversationId: 'c1', latestSequence: 6, changeType: 'message-created' })
    expect(handler).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1000)
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveBeenCalledWith([{ conversationId: 'c1', afterSequence: 4, latestSequence: 6 }])

    dispatcher.resetChatAlerts()
    vi.useRealTimers()
  })
})
