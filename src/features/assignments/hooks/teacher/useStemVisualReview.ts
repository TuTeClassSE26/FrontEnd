import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { stemVisualApi } from '../../api/stemVisual.api'
import type { VisualCandidate } from '../../types/stemVisual.types'
import type { AssignmentReview } from '../../types/assignmentReview.types'
import { assignmentQueryKeys } from '../assignmentQueryKeys'

type VisualAction = 'confirm-only' | 'confirm-question' | 'regenerate' | 'approve' | 'cancel' | 'remove' | 'reject'

export function useStemVisualReview(jobId: string, questionId: string, revision?: number, dirty = false) {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: assignmentQueryKeys.stemVisual(jobId, questionId, revision),
    queryFn: () => stemVisualApi.review(jobId, questionId),
    enabled: /^[0-9a-f-]{36}$/i.test(jobId) && /^[0-9a-f-]{36}$/i.test(questionId),
    retry: false,
    // Only work for the current question version matters; leftovers of older versions must not keep polling.
    refetchInterval: query => query.state.data?.candidates.some(candidate =>
      candidate.questionVersion === query.state.data?.questionVersion
      && ['PENDING', 'QUEUED', 'PROCESSING'].includes(candidate.status)) ? 3000 : false,
  })
  const mutation = useMutation({
    mutationFn: async ({ action, candidate }: { action: VisualAction; candidate?: VisualCandidate }) => {
      const review = query.data
      if (!review || dirty) throw new Error('Lưu câu hỏi và tải lại hình trước khi thao tác.')
      if (action === 'confirm-only') {
        // Confirms the edited/flagged question without asking for an image: algebra questions
        // have no figure to draw and must still be publishable.
        return await stemVisualApi.confirmQuestion(jobId, questionId, {
          questionVersion: review.questionVersion,
          snapshotHash: review.snapshotHash,
        })
      }
      if (action === 'confirm-question') {
        return await stemVisualApi.confirmAndRegenerate(jobId, questionId, {
          questionVersion: review.questionVersion,
          snapshotHash: review.snapshotHash,
          idempotencyKey: crypto.randomUUID(),
        })
      } else if (action === 'regenerate') {
        await stemVisualApi.regenerate(jobId, questionId, {
          questionVersion: review.questionVersion,
          snapshotHash: review.snapshotHash,
          idempotencyKey: crypto.randomUUID(),
        })
      } else {
        if (!candidate) throw new Error('Không tìm thấy phiên bản hình cần thao tác.')
        await stemVisualApi.select(jobId, questionId, action, {
          questionVersion: candidate.questionVersion,
          snapshotHash: candidate.snapshotHash,
          visualId: candidate.visualId,
          visualVersion: candidate.visualVersion,
          expectedOutputHash: candidate.outputHash,
        })
      }
    },
    onSuccess: async (confirmed, variables) => {
      if ((variables.action === 'confirm-question' || variables.action === 'confirm-only') && confirmed) {
        queryClient.setQueryData(assignmentQueryKeys.stemVisual(jobId, questionId, revision), confirmed)
        queryClient.setQueryData(assignmentQueryKeys.stemVisual(jobId, questionId, confirmed.questionVersion), confirmed)
        queryClient.setQueryData<AssignmentReview>(assignmentQueryKeys.importReview(jobId), current => current
          ? { ...current, questions: current.questions.map(question => question.questionId === questionId
            ? { ...question, questionVersion: confirmed.questionVersion, snapshotHash: confirmed.snapshotHash }
            : question) }
          : current)
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: assignmentQueryKeys.stemVisual(jobId, questionId, revision) }),
        queryClient.invalidateQueries({ queryKey: assignmentQueryKeys.importReview(jobId) }),
      ])
    },
    onError: () => { void query.refetch() },
  })
  return { query, mutation }
}
