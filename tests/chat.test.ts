import { beforeEach, describe, expect, it } from 'vitest'
import {
  createOptimisticMessage,
  mapConversationDto,
  mapMessageDto,
  mergeMessageDtos,
  mergeMessagesByClientId,
  messageDirection,
} from '@/features/chat/services/chatMapper'
import { filterConversations, findRoomByClassName, pickLatestConversation, sortConversations } from '@/features/chat/utils/chat.utils'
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
      peerStudentId: '44444444-4444-4444-4444-444444444444',
      memberCount: null,
    }, 'teacher')
    expect(direct.kind).toBe('direct')
    expect(direct.name).toBe('Lan Nguyễn')
    expect(direct.studentId).toBe('44444444-4444-4444-4444-444444444444')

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
