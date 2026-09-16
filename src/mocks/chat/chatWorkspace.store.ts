import type { ChatClassRoom, ChatConversation, ChatMessage, ChatWorkspace } from '@/features/chat/types/chat.types'
import { formatChatClock } from '@/features/chat/utils/chat.utils'

export const CURRENT_STUDENT_NAME = 'Lan Nguyễn'
export const CURRENT_TEACHER_NAME = 'Cô Nguyễn Lan'

function group(date: string, items: ChatMessage[]): ChatConversation['messages'][number] {
  return { date, items }
}

function classChannel(id: string, preview: string, time: string, unread: number, memberCount: number, messages: ChatConversation['messages']): ChatConversation {
  return {
    id,
    kind: 'class',
    name: 'Cả lớp',
    tag: { text: 'Chung lớp', tone: 'green' },
    preview,
    time,
    unread,
    memberCount,
    messages,
  }
}

function emptyDirectWithStudent(id: string): ChatConversation {
  return {
    id,
    kind: 'direct',
    name: CURRENT_STUDENT_NAME,
    tag: { text: 'Riêng', tone: 'violet' },
    preview: 'Chưa có tin nhắn',
    time: '—',
    unread: 0,
    studentId: 'HS0123',
    online: false,
    stats: { attendance: '—', homework: '—', gpa: '—' },
    alert: null,
    warning: null,
    note: '',
    activities: [],
    messages: [],
  }
}

const seed: ChatWorkspace = {
  rooms: [
    {
      className: 'Toán 9A',
      subject: 'Toán học',
      conversations: [
        classChannel('class-toan-9a', 'Cô nhắc hạn nộp bài buổi 16.', '09:40', 1, 30, [
          group('20/05/2024', [
            { id: 'c1', senderName: CURRENT_TEACHER_NAME, senderRole: 'teacher', text: 'Các em nhớ nộp bài tập buổi 16 trước 20:00 hôm nay nhé.', time: '09:30', read: true },
            { id: 'c2', senderName: 'Minh Trần', senderRole: 'student', text: 'Dạ em đã nhận ạ.', time: '09:35' },
            { id: 'c3', senderName: CURRENT_TEACHER_NAME, senderRole: 'teacher', text: 'Cô nhắc hạn nộp bài buổi 16.', time: '09:40', read: true },
          ]),
        ]),
        {
          id: 'lan',
          kind: 'direct',
          name: 'Lan Nguyễn',
          tag: { text: 'Chưa hiểu bài', tone: 'violet' },
          preview: 'Em không hiểu câu 5 bài 2 ạ...',
          time: '09:23',
          unread: 2,
          studentId: 'HS0123',
          online: true,
          stats: { attendance: '93%', homework: '18/20', gpa: '8.2' },
          alert: '1 bài tập chưa nộp',
          warning: 'Nộp bài trễ 2 lần trong tuần qua',
          note: 'Em học tốt phần đại số, cần luyện thêm hình học không gian.',
          activities: [
            { icon: 'violet', label: 'Hỏi bài', time: 'Hôm nay · 09:20' },
            { icon: 'green', label: 'Nộp bài', time: 'Hôm qua · 18:45' },
            { icon: 'blue', label: 'Phản hồi từ GV', time: '19/05 · 14:30' },
          ],
          messages: [
            group('20/05/2024', [
              { id: 'l1', senderName: 'Lan Nguyễn', senderRole: 'student', text: 'Cô ơi em không hiểu câu 5 bài 2 phần phương trình ạ.', time: '09:15' },
              { id: 'l2', senderName: 'Lan Nguyễn', senderRole: 'student', text: 'Em có gửi bài làm ạ.', time: '09:18', file: { attachmentId: 'mock-l2', conversationId: 'lan', name: 'bt_toan_phuong_trinh.pdf', size: '245 KB', sizeBytes: 245000, type: 'pdf', mediaKind: 'Document', contentType: 'application/pdf' } },
              { id: 'l3', senderName: CURRENT_TEACHER_NAME, senderRole: 'teacher', text: 'Cô đã nhận bài của em. Câu 5 em thử đặt ẩn số x rồi rút gọn vế trái về dạng ax + b nhé.', time: '09:22', read: true },
              { id: 'l4', senderName: CURRENT_TEACHER_NAME, senderRole: 'teacher', text: 'Cô gửi em lời giải mẫu câu 5.', time: '09:23', read: true, file: { attachmentId: 'mock-l4', conversationId: 'lan', name: 'Loi_giai_cau_5_bai_2.pdf', size: '128 KB', sizeBytes: 128000, type: 'doc', mediaKind: 'Document', contentType: 'application/pdf' } },
            ]),
          ],
        },
        {
          id: 'minh',
          kind: 'direct',
          name: 'Minh Trần',
          tag: { text: 'Bài tập', tone: 'blue' },
          preview: 'Em nộp bài tập buổi 15 ạ',
          time: '08:45',
          unread: 1,
          studentId: 'HS0087',
          online: false,
          stats: { attendance: '96%', homework: '19/20', gpa: '8.8' },
          alert: null,
          warning: null,
          note: 'Học sinh chăm chỉ, thường xuyên nộp bài đúng hạn.',
          activities: [
            { icon: 'green', label: 'Nộp bài', time: 'Hôm nay · 08:40' },
            { icon: 'blue', label: 'Phản hồi từ GV', time: '18/05 · 10:00' },
          ],
          messages: [
            group('20/05/2024', [
              { id: 'm1', senderName: 'Minh Trần', senderRole: 'student', text: 'Cô ơi em nộp bài tập buổi 15 ạ.', time: '08:45' },
            ]),
          ],
        },
        {
          id: 'hoa',
          kind: 'direct',
          name: 'Hoa Lê',
          tag: { text: 'Điểm số', tone: 'amber' },
          preview: 'Em muốn hỏi điểm kiểm tra 15 phút',
          time: 'Hôm qua',
          unread: 0,
          studentId: 'HS0156',
          online: false,
          stats: { attendance: '88%', homework: '16/20', gpa: '7.5' },
          alert: '2 bài tập chưa nộp',
          warning: 'Điểm TB giảm so với tháng trước',
          note: 'Cần nhắc nhở về việc ôn tập trước kiểm tra.',
          activities: [{ icon: 'violet', label: 'Hỏi điểm', time: 'Hôm qua · 16:20' }],
          messages: [
            group('19/05/2024', [
              { id: 'h1', senderName: 'Hoa Lê', senderRole: 'student', text: 'Cô ơi em muốn hỏi điểm bài kiểm tra 15 phút ạ.', time: '16:20' },
            ]),
          ],
        },
        {
          id: 'duc',
          kind: 'direct',
          name: 'Đức Phạm',
          tag: { text: 'Chưa hiểu bài', tone: 'violet' },
          preview: 'Em hỏi về hệ phương trình',
          time: '18/05',
          unread: 0,
          studentId: 'HS0201',
          online: true,
          stats: { attendance: '91%', homework: '17/20', gpa: '7.9' },
          alert: null,
          warning: null,
          note: '',
          activities: [],
          messages: [
            group('18/05/2024', [
              { id: 'd1', senderName: 'Đức Phạm', senderRole: 'student', text: 'Cô ơi em không hiểu cách giải hệ phương trình ạ.', time: '14:10' },
              { id: 'd2', senderName: CURRENT_TEACHER_NAME, senderRole: 'teacher', text: 'Em thử dùng phương pháp thế nhé, cô sẽ giải thích thêm buổi sau.', time: '15:30', read: true },
            ]),
          ],
        },
      ],
    },
    {
      className: 'Web Foundation K12',
      subject: 'Lập trình web',
      conversations: [
        classChannel('class-web-k12', 'Em gặp lỗi khi chạy JavaScript', '10:15', 0, 24, [
          group('20/05/2024', [
            { id: 'w0', senderName: CURRENT_TEACHER_NAME, senderRole: 'teacher', text: 'Buổi sau các em mang laptop để chữa bài JavaScript.', time: '09:00', read: true },
          ]),
        ]),
        {
          id: 'khanh',
          kind: 'direct',
          name: 'Khánh Ngô',
          tag: { text: 'Bài tập', tone: 'blue' },
          preview: 'Em gặp lỗi khi chạy JavaScript',
          time: '10:15',
          unread: 3,
          studentId: 'HS0301',
          online: true,
          stats: { attendance: '95%', homework: '12/14', gpa: '8.5' },
          alert: null,
          warning: null,
          note: 'Có năng khiếu lập trình, cần bài tập nâng cao.',
          activities: [{ icon: 'violet', label: 'Hỏi bài', time: 'Hôm nay · 10:10' }],
          messages: [
            group('20/05/2024', [
              { id: 'k1', senderName: 'Khánh Ngô', senderRole: 'student', text: 'Cô ơi em chạy code JavaScript bị lỗi undefined ạ.', time: '10:15' },
            ]),
          ],
        },
        emptyDirectWithStudent('lan-web'),
      ],
    },
    {
      className: 'Vật lý 9A',
      subject: 'Vật lý',
      conversations: [
        classChannel('class-ly-9a', 'Chưa có tin nhắn', '—', 0, 28, []),
        emptyDirectWithStudent('lan-ly'),
      ],
    },
    {
      className: 'Ngữ văn 9A',
      subject: 'Ngữ văn',
      conversations: [
        classChannel('class-van-9a', 'Chưa có tin nhắn', '—', 0, 26, []),
        emptyDirectWithStudent('lan-van'),
      ],
    },
  ],
}

let workspace: ChatWorkspace = structuredClone(seed)

export function resetChatWorkspace() {
  workspace = structuredClone(seed)
}

export function getChatWorkspace(): ChatWorkspace {
  return structuredClone(workspace)
}

function roomOf(className: string): ChatClassRoom | undefined {
  return workspace.rooms.find(room => room.className === className)
}

export function markConversationRead(className: string, conversationId: string) {
  const conversation = roomOf(className)?.conversations.find(item => item.id === conversationId)
  if (conversation) conversation.unread = 0
  return getChatWorkspace()
}

export function appendChatMessage(className: string, conversationId: string, senderName: string, senderRole: 'teacher' | 'student', text: string) {
  const trimmed = text.trim()
  const conversation = roomOf(className)?.conversations.find(item => item.id === conversationId)
  if (!conversation || !trimmed) return getChatWorkspace()
  const time = formatChatClock()
  const message: ChatMessage = {
    id: `local-${Date.now()}`,
    senderName,
    senderRole,
    text: trimmed,
    time,
    read: false,
  }
  const lastGroup = conversation.messages.at(-1)
  if (lastGroup?.date === 'Hôm nay') lastGroup.items.push(message)
  else conversation.messages.push({ date: 'Hôm nay', items: [message] })
  conversation.preview = trimmed
  conversation.time = time
  conversation.unread = 0
  return getChatWorkspace()
}

export function studentConversationsFor(room: ChatClassRoom): ChatConversation[] {
  const classThread = room.conversations.find(conversation => conversation.kind === 'class')
  const mine = room.conversations.find(conversation => conversation.kind === 'direct' && conversation.name === CURRENT_STUDENT_NAME)
  const privateThread = mine
    ? { ...mine, name: `Cô/thầy ${CURRENT_TEACHER_NAME.replace(/^(cô\/thầy|cô|thầy)\s+/i, '')}`, tag: { text: 'Riêng', tone: 'violet' as const } }
    : null
  return [classThread, privateThread].filter((item): item is ChatConversation => Boolean(item))
}
