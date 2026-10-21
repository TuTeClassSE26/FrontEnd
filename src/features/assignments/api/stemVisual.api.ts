import { apiClient } from '@/services/api/apiClient'
import type { VisualReview, VisualSelectionInput } from '../types/stemVisual.types'
const endpoint = (jobId: string, questionId: string) => `/api/exam-imports/${encodeURIComponent(jobId)}/questions/${encodeURIComponent(questionId)}/visuals`
export const stemVisualApi = {
  async review(jobId: string, questionId: string): Promise<VisualReview> {
    return (await apiClient.get<VisualReview>(endpoint(jobId, questionId))).data
  },
  async confirmQuestion(jobId: string, questionId: string, input: { questionVersion: number; snapshotHash: string }) {
    return (await apiClient.post<VisualReview>(`${endpoint(jobId, questionId)}/confirm-question`, input)).data
  },
  async confirmAndRegenerate(jobId: string, questionId: string, input: { questionVersion: number; snapshotHash: string; idempotencyKey: string }) {
    return (await apiClient.post<VisualReview>(`${endpoint(jobId, questionId)}/confirm-and-regenerate`, input)).data
  },
  async select(jobId: string, questionId: string, action: 'approve' | 'cancel' | 'remove' | 'reject', input: VisualSelectionInput) {
    await apiClient.post(`${endpoint(jobId, questionId)}/${action}`, input)
  },
  async regenerate(jobId: string, questionId: string, input: { questionVersion: number; snapshotHash: string; idempotencyKey: string; sourceVisualId?: string; sourceVisualVersion?: number }) {
    return (await apiClient.post<{ operationId: string }>(`${endpoint(jobId, questionId)}/regenerate`, input)).data
  },
}
