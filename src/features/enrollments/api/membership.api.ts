import { apiClient } from '@/services/api/apiClient'
import type { ClassMembers, JoinClassPreview, JoinClassResult } from '../types/membership.types'

const invitationRequest = (invitation: string) => ({ invitation: invitation.trim() })

export async function previewJoinClass(invitation: string) {
  return (await apiClient.post<JoinClassPreview>('/api/classes/join/preview', invitationRequest(invitation))).data
}

export async function joinClass(invitation: string) {
  return (await apiClient.post<JoinClassResult>('/api/classes/join', invitationRequest(invitation))).data
}

export async function getClassMembers(classId: string) {
  return (await apiClient.get<ClassMembers>(`/api/classes/${encodeURIComponent(classId)}/members`)).data
}
