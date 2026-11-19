import { message } from 'antd'
import { useEffect, useSyncExternalStore } from 'react'
import type { QueryClient } from '@tanstack/react-query'
import { useQueryClient } from '@tanstack/react-query'
import { teacherGradingApi } from '../api/teacherGrading.api'
import { teacherGradingQueryKeys } from '../hooks/teacherGradingQueryKeys'
import { pendingRubricReviewStore } from './pendingRubricReviewStore'

interface RubricJob {
  ids: string[]
  startedAt: number
}

const STORAGE_PREFIX = 'rubric_generating_'
const POLL_INTERVAL_MS = 3000
const GENERATE_TIMEOUT_MS = 5 * 60 * 1000
const listeners = new Set<() => void>()
const timers = new Map<string, number>()
const keyOf = (assignmentId: string) => assignmentId.trim().toLowerCase()
const notify = () => listeners.forEach((listener) => listener())

function readJob(key: string): RubricJob | null {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key)
    if (!raw) return null
    const job = JSON.parse(raw) as RubricJob
    if (!Array.isArray(job.ids) || typeof job.startedAt !== 'number') return null
    if (Date.now() - job.startedAt > GENERATE_TIMEOUT_MS) {
      localStorage.removeItem(STORAGE_PREFIX + key)
      return null
    }
    return job
  } catch {
    return null
  }
}

function writeJob(key: string, job: RubricJob | null) {
  try {
    if (job) localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(job))
    else localStorage.removeItem(STORAGE_PREFIX + key)
  } catch {
    // Storage can be unavailable; the in-memory poller still works for this session.
  }
  notify()
}

function stopPolling(key: string) {
  const timer = timers.get(key)
  if (timer !== undefined) window.clearInterval(timer)
  timers.delete(key)
}

function startPolling(assignmentId: string, queryClient: QueryClient) {
  const key = keyOf(assignmentId)
  if (!key || timers.has(key)) return
  const tick = async () => {
    const job = readJob(key)
    if (!job) {
      stopPolling(key)
      notify()
      return
    }
    try {
      const latest = await teacherGradingApi.getGrading(assignmentId)
      const ready = job.ids.every((id) => latest.questions.find((row) => row.questionId === id)?.hasRubric !== false)
      if (ready) {
        stopPolling(key)
        writeJob(key, null)
        queryClient.setQueryData(teacherGradingQueryKeys.assignment(assignmentId), latest)
        void queryClient.invalidateQueries({ queryKey: teacherGradingQueryKeys.assignment(assignmentId) })
        pendingRubricReviewStore.set(assignmentId, [...pendingRubricReviewStore.get(assignmentId).ids, ...job.ids], true)
      } else if (Date.now() - job.startedAt > GENERATE_TIMEOUT_MS) {
        stopPolling(key)
        writeJob(key, null)
        void message.error('Tạo barem quá lâu. Điểm AI chưa dùng sẽ được hoàn lại; hãy thử lại sau.')
      }
    } catch {
      // Keep polling until the timeout; a single failed refresh is not fatal.
    }
  }
  timers.set(key, window.setInterval(() => void tick(), POLL_INTERVAL_MS))
  void tick()
}

/** Rubric generation is queued server-side; this remembers it so the UI survives leaving and re-entering the page. */
export const rubricGeneratingStore = {
  get: (assignmentId: string) => readJob(keyOf(assignmentId)) !== null,
  start: (assignmentId: string, ids: string[], queryClient: QueryClient) => {
    const key = keyOf(assignmentId)
    if (!key) return
    writeJob(key, { ids, startedAt: Date.now() })
    startPolling(assignmentId, queryClient)
  },
  cancel: (assignmentId: string) => {
    const key = keyOf(assignmentId)
    stopPolling(key)
    writeJob(key, null)
  },
  resume: (assignmentId: string, queryClient: QueryClient) => {
    if (readJob(keyOf(assignmentId))) startPolling(assignmentId, queryClient)
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

export function useRubricGenerating(assignmentId: string): boolean {
  const queryClient = useQueryClient()
  const generating = useSyncExternalStore(
    rubricGeneratingStore.subscribe,
    () => rubricGeneratingStore.get(assignmentId),
    () => false,
  )
  // Re-attach to a job started before the page was left or reloaded.
  useEffect(() => {
    rubricGeneratingStore.resume(assignmentId, queryClient)
  }, [assignmentId, queryClient])
  return generating
}
