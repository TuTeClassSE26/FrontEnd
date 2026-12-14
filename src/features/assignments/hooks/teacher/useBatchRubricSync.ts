import {
  clearBatchRubricPending,
  failBatchRubricPending,
  getBatchRubricOperation,
  isBatchRubricPending,
  matchesBatchRubricJob,
} from '@/features/assignments/utils/batchRubricStore'
import {
  subscribeAppHubStarted,
  subscribeRubricBatchCompleted,
} from '@/services/realtime/appHubConnection'
import { message } from 'antd'
import { useEffect, useRef, useState } from 'react'

interface UseBatchRubricSyncOptions {
  effectiveJobId: string
  effectiveAssignmentId: string
  isBatchGenerating: boolean
  setIsBatchGenerating: (generating: boolean) => void
  setBatchProgress: (progress: number) => void
  onRefreshReview?: () => Promise<unknown>
}

const normalizeId = (id: unknown) => String(id ?? '').trim().toLowerCase()

/**
 * Keeps the review in step with a batch "Tạo Barem AI" run: reloads it when the run's completion event
 * arrives, and also when the realtime hub reconnects, the tab comes back or the network returns
 * (realtime delivery has no replay guarantee). A failed reload is exposed with a retry action.
 */
export function useBatchRubricSync({
  effectiveJobId,
  effectiveAssignmentId,
  isBatchGenerating,
  setIsBatchGenerating,
  setBatchProgress,
  onRefreshReview,
}: UseBatchRubricSyncOptions) {
  const [isBatchSynchronizing, setIsBatchSynchronizing] = useState(false)
  const [batchSyncError, setBatchSyncError] = useState(false)
  const retryBatchRefreshRef = useRef<(() => void) | null>(null)

  // Recover durable data without treating an HTTP refresh (or an old rubric) as completion of the AI run.
  useEffect(() => {
    if (!onRefreshReview) return
    let active = true
    let refreshing = false
    const refresh = () => {
      if (!active || refreshing || document.visibilityState === 'hidden') return
      refreshing = true
      void onRefreshReview()
        .then(() => {
          if (active && retryBatchRefreshRef.current === refresh) {
            setBatchSyncError(false)
            retryBatchRefreshRef.current = null
          }
        })
        .catch(() => {
          if (active) {
            setBatchSyncError(true)
            retryBatchRefreshRef.current = refresh
          }
        })
        .finally(() => {
          refreshing = false
        })
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    const unsubscribe = subscribeAppHubStarted(refresh)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', refresh)
    // Import review is the durable endpoint; there is no rubric batch status API.
    const timer = isBatchGenerating ? window.setInterval(refresh, 10_000) : undefined
    return () => {
      active = false
      unsubscribe()
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', refresh)
      window.clearInterval(timer)
      if (retryBatchRefreshRef.current === refresh) retryBatchRefreshRef.current = null
    }
  }, [isBatchGenerating, effectiveJobId, effectiveAssignmentId, onRefreshReview])

  useEffect(() => {
    if (!onRefreshReview) return
    let active = true
    setIsBatchSynchronizing(false)
    setBatchSyncError(false)
    const unsubscribe = subscribeRubricBatchCompleted((payload) => {
      const ids = [payload.jobId, payload.assignmentId].map(normalizeId).filter(Boolean)
      const matching = [effectiveJobId, effectiveAssignmentId]
        .map(normalizeId)
        .some((id) => ids.includes(id))
      const scopeId = effectiveAssignmentId || effectiveJobId
      // An event of another assignment or of an older batch is not ours.
      if (!matching || !matchesBatchRubricJob(scopeId, payload.batchJobId)) return
      const operation = getBatchRubricOperation(scopeId)
      const failed = String(payload.status ?? '').toUpperCase() === 'FAILED'
      if (failed) {
        failBatchRubricPending(scopeId, operation)
        message.error('Tạo Barem AI thất bại. Vui lòng thử lại.')
      }
      const refresh = () => {
        if (!active) return
        setIsBatchSynchronizing(true)
        setBatchSyncError(false)
        void onRefreshReview()
          .then(() => {
            if (!active) return
            if (!failed) clearBatchRubricPending(scopeId, operation)
            setIsBatchGenerating(isBatchRubricPending(scopeId))
            setBatchProgress(0)
            if (retryBatchRefreshRef.current === refresh) retryBatchRefreshRef.current = null
          })
          .catch(() => {
            // The failure is shown through batchSyncError, with a retry action.
            if (active) setBatchSyncError(true)
          })
          .finally(() => {
            if (active) setIsBatchSynchronizing(false)
          })
      }
      retryBatchRefreshRef.current = refresh
      refresh()
    })
    return () => {
      active = false
      retryBatchRefreshRef.current = null
      unsubscribe()
    }
  }, [effectiveJobId, effectiveAssignmentId, onRefreshReview, setIsBatchGenerating, setBatchProgress])

  return { isBatchSynchronizing, batchSyncError, retryBatchRefreshRef }
}
