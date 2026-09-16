import { apiClient } from '@/services/api/apiClient'
import type {
  ChatAttachmentDto,
  ChatAttachmentListDto,
  ChatConversationDto,
  ChatMentionCandidateListDto,
  ChatMessageDto,
  ChatMessageLinkListDto,
  ChatMessageListDto,
  ChatPinnedMessageDto,
  ChatPinnedMessageListDto,
  ChatReadStateDto,
  SendChatMessageRequest,
  UpdateChatReadStateRequest,
} from '../types/chat.api'

export async function fetchClassConversations(classId: string): Promise<ChatConversationDto[]> {
  const response = await apiClient.get<ChatConversationDto[]>(
    `/api/communications/classes/${classId}/conversations`,
  )
  return response.data
}

export async function fetchChatMessages(
  conversationId: string,
  params?: { beforeSequence?: number; afterSequence?: number; limit?: number },
): Promise<ChatMessageListDto> {
  const response = await apiClient.get<ChatMessageListDto>(
    `/api/communications/conversations/${conversationId}/messages`,
    { params },
  )
  return response.data
}

export async function sendChatMessage(
  conversationId: string,
  body: SendChatMessageRequest,
): Promise<ChatMessageDto> {
  const response = await apiClient.post<ChatMessageDto>(
    `/api/communications/conversations/${conversationId}/messages`,
    body,
  )
  return response.data
}

export async function updateChatReadState(
  conversationId: string,
  body: UpdateChatReadStateRequest,
): Promise<ChatReadStateDto> {
  const response = await apiClient.put<ChatReadStateDto>(
    `/api/communications/conversations/${conversationId}/read-state`,
    body,
  )
  return response.data
}

export async function uploadChatAttachment(
  conversationId: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<ChatAttachmentDto> {
  const formData = new FormData()
  formData.append('file', file)
  const response = await apiClient.post<ChatAttachmentDto>(
    `/api/communications/conversations/${conversationId}/attachments`,
    formData,
    {
      timeout: 120_000,
      onUploadProgress: event => {
        if (!onProgress || !event.total) return
        onProgress(Math.round((event.loaded / event.total) * 100))
      },
      transformRequest: [(data, headers) => {
        if (data instanceof FormData) {
          headers.delete('Content-Type')
        }
        return data
      }],
    },
  )
  return response.data
}

export async function fetchChatAttachmentContent(attachmentId: string): Promise<Blob> {
  const response = await apiClient.get<Blob>(
    `/api/communications/attachments/${attachmentId}/content`,
    {
      responseType: 'blob',
      timeout: 120_000,
    },
  )
  return response.data
}

export async function fetchChatAttachments(
  conversationId: string,
  params: { mediaKind: 'Image' | 'File'; beforeSequence?: number; limit?: number },
): Promise<ChatAttachmentListDto> {
  const response = await apiClient.get<ChatAttachmentListDto>(
    `/api/communications/conversations/${conversationId}/attachments`,
    { params },
  )
  return response.data
}

export async function fetchChatLinks(
  conversationId: string,
  params?: { beforeSequence?: number; limit?: number },
): Promise<ChatMessageLinkListDto> {
  const response = await apiClient.get<ChatMessageLinkListDto>(
    `/api/communications/conversations/${conversationId}/links`,
    { params },
  )
  return response.data
}

export async function fetchChatMentionCandidates(
  conversationId: string,
  query?: string,
): Promise<ChatMentionCandidateListDto> {
  const response = await apiClient.get<ChatMentionCandidateListDto>(
    `/api/communications/conversations/${conversationId}/mention-candidates`,
    { params: { query, limit: 20 } },
  )
  return response.data
}

export async function fetchChatMessagesAround(
  conversationId: string,
  messageId: string,
  limit = 50,
): Promise<ChatMessageListDto> {
  const response = await apiClient.get<ChatMessageListDto>(
    `/api/communications/conversations/${conversationId}/messages/around/${messageId}`,
    { params: { limit } },
  )
  return response.data
}

export async function recallChatMessage(conversationId: string, messageId: string): Promise<void> {
  await apiClient.put(`/api/communications/conversations/${conversationId}/messages/${messageId}/recall`)
}

export async function hideChatMessageForMe(conversationId: string, messageId: string): Promise<void> {
  await apiClient.put(`/api/communications/conversations/${conversationId}/messages/${messageId}/hidden-for-me`)
}

export async function setChatReaction(conversationId: string, messageId: string, emojiCode: string): Promise<void> {
  await apiClient.put(`/api/communications/conversations/${conversationId}/messages/${messageId}/reaction`, { emojiCode })
}

export async function clearChatReaction(conversationId: string, messageId: string): Promise<void> {
  await apiClient.delete(`/api/communications/conversations/${conversationId}/messages/${messageId}/reaction`)
}

export async function fetchChatPins(conversationId: string): Promise<ChatPinnedMessageListDto> {
  const response = await apiClient.get<ChatPinnedMessageListDto>(
    `/api/communications/conversations/${conversationId}/pins`,
  )
  return response.data
}

export async function pinChatMessage(conversationId: string, messageId: string): Promise<ChatPinnedMessageDto> {
  const response = await apiClient.put<ChatPinnedMessageDto>(
    `/api/communications/conversations/${conversationId}/messages/${messageId}/pin`,
  )
  return response.data
}

export async function unpinChatMessage(conversationId: string, pinId: string): Promise<void> {
  await apiClient.delete(`/api/communications/conversations/${conversationId}/pins/${pinId}`)
}

