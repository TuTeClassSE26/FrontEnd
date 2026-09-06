import type { AssignmentImportStatus, TrackedAssignmentImportJob } from '../types/assignmentImport.types'

const STORAGE_KEY = 'tuteclass.assignments.exam-import-jobs.v1'
const CHANGE_EVENT = 'tuteclass:assignment-import-jobs-changed'

let snapshot: TrackedAssignmentImportJob[] = readJobs()

function isTrackedJob(value: unknown): value is TrackedAssignmentImportJob {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<TrackedAssignmentImportJob>
  return typeof candidate.jobId === 'string'
    && typeof candidate.examName === 'string'
    && typeof candidate.classId === 'string'
    && typeof candidate.createdAt === 'string'
}

function readJobs(): TrackedAssignmentImportJob[] {
  if (typeof window === 'undefined') return []
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isTrackedJob) : []
  } catch {
    return []
  }
}

function writeJobs(jobs: TrackedAssignmentImportJob[]) {
  snapshot = jobs
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs))
  } catch {
    // The in-memory tracker remains available when local storage is blocked.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function getTrackedAssignmentImportJobs() {
  return snapshot
}

export function subscribeTrackedAssignmentImportJobs(listener: () => void) {
  if (typeof window === 'undefined') return () => undefined
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return
    snapshot = readJobs()
    listener()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(CHANGE_EVENT, listener)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(CHANGE_EVENT, listener)
  }
}

export function trackAssignmentImportJob(job: Omit<TrackedAssignmentImportJob, 'lastNotifiedStatus'>) {
  const current = snapshot.find((item) => item.jobId === job.jobId)
  if (current) {
    writeJobs(snapshot.map((item) => item.jobId === job.jobId ? { ...item, ...job, createdAt: item.createdAt, lastNotifiedStatus: item.lastNotifiedStatus } : item))
    return
  }
  writeJobs([job, ...snapshot].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
}

export function removeTrackedAssignmentImportJob(jobId: string) {
  const next = snapshot.filter((item) => item.jobId !== jobId)
  if (next.length !== snapshot.length) writeJobs(next)
}

export function markAssignmentImportJobNotified(jobId: string, status: AssignmentImportStatus) {
  const current = snapshot.find((item) => item.jobId === jobId)
  if (!current || current.lastNotifiedStatus === status) return
  writeJobs(snapshot.map((item) => item.jobId === jobId ? { ...item, lastNotifiedStatus: status } : item))
}
