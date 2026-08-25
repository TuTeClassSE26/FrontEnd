import type { ExamImportStatus, TrackedExamImportJob } from '../types/examImport.types'

const STORAGE_KEY = 'tuteclass.assignments.exam-import-jobs.v1'
const CHANGE_EVENT = 'tuteclass:exam-import-jobs-changed'

let snapshot: TrackedExamImportJob[] = readJobs()

function isTrackedJob(value: unknown): value is TrackedExamImportJob {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<TrackedExamImportJob>
  return typeof candidate.jobId === 'string'
    && typeof candidate.examName === 'string'
    && typeof candidate.classId === 'string'
    && typeof candidate.createdAt === 'string'
}

function readJobs(): TrackedExamImportJob[] {
  if (typeof window === 'undefined') return []
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isTrackedJob) : []
  } catch {
    return []
  }
}

function writeJobs(jobs: TrackedExamImportJob[]) {
  snapshot = jobs
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs))
  } catch {
    // Keep the in-memory tracker usable when storage is unavailable.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function getTrackedExamImportJobs() {
  return snapshot
}

export function subscribeTrackedExamImportJobs(listener: () => void) {
  if (typeof window === 'undefined') return () => undefined
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return
    snapshot = readJobs()
    listener()
  }
  const onLocalChange = () => listener()
  window.addEventListener('storage', onStorage)
  window.addEventListener(CHANGE_EVENT, onLocalChange)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(CHANGE_EVENT, onLocalChange)
  }
}

export function trackExamImportJob(job: Omit<TrackedExamImportJob, 'lastNotifiedStatus'>) {
  const current = snapshot.find((item) => item.jobId === job.jobId)
  if (current) return
  writeJobs([job, ...snapshot].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
}

export function removeTrackedExamImportJob(jobId: string) {
  const next = snapshot.filter((item) => item.jobId !== jobId)
  if (next.length !== snapshot.length) writeJobs(next)
}

export function markExamImportJobNotified(jobId: string, status: ExamImportStatus) {
  const current = snapshot.find((item) => item.jobId === jobId)
  if (!current || current.lastNotifiedStatus === status) return
  writeJobs(snapshot.map((item) => item.jobId === jobId ? { ...item, lastNotifiedStatus: status } : item))
}
