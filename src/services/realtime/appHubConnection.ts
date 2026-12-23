import { HubConnection, HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr'
import { normalizeAiEvent } from './normalizeAiEvent'
import { env } from '@/config/env.config'
import { getAccessToken } from '@/services/auth/tokenStorage'
import { endSessionForLockedAccount } from '@/services/auth/accountLock'
import { createLogger } from '@/services/logger'

const logger = createLogger('AppHub')

type Rubric = Record<string, unknown>

type InboxListener = (eventId: string) => void
export type ChatChangedPayload = {
  schemaVersion?: number
  eventId?: string
  conversationId?: string
  latestSequence?: number | null
  changeType?: string
  messageId?: string | null
}
type ChatListener = (payload: ChatChangedPayload) => void
type ChatReadListener = (eventId: string) => void
type HubStartedListener = (info: { reconnect: boolean }) => void

export interface RubricBatchCompletedPayload {
  eventId?: string
  batchJobId?: string
  jobId?: string | null
  assignmentId?: string | null
  status?: 'COMPLETED' | 'FAILED' | string
  totalCount: number
  successCount: number
  rubrics: Rubric[]
}

export interface EssayBatchCompletedPayload {
  eventId?: string
  batchJobId?: string
  jobId?: string | null
  assignmentId?: string | null
  submissionId?: string | null
  status?: 'COMPLETED' | 'FAILED' | string
  completedCount?: number
  totalCount?: number
}

type RubricBatchCompletedListener = (payload: RubricBatchCompletedPayload) => void
type EssayBatchCompletedListener = (payload: EssayBatchCompletedPayload) => void

// Listener sets survive hot reload by living on globalThis; typed here instead of casting to any.
const hubGlobals = globalThis as typeof globalThis & {
  __rubricCompletedListeners?: Set<RubricBatchCompletedListener>
  __essayCompletedListeners?: Set<EssayBatchCompletedListener>
}

const reconnectDelays = [
  () => 0 + Math.random() * 2000,
  () => 2000 + Math.random() * 3000,
  () => 10000 + Math.random() * 5000,
  () => 30000 + Math.random() * 30000,
]

let connection: HubConnection | null = null
let startChain: Promise<void> = Promise.resolve()
let listeners = new Set<InboxListener>()
let tuitionListeners = new Set<(classId: string) => void>()
let chatListeners = new Set<ChatListener>()
let chatReadListeners = new Set<ChatReadListener>()
let hubStartedListeners = new Set<HubStartedListener>()
let reconnectAttempt = 0
let stoppedForAuth = false
let connectionStarts = 0

function nextDelay() {
  const index = Math.min(reconnectAttempt, reconnectDelays.length - 1)
  reconnectAttempt += 1
  return reconnectDelays[index]()
}

function shouldPause() {
  return document.visibilityState === 'hidden' || !navigator.onLine
}

async function createConnection() {
  const hub = new HubConnectionBuilder()
    .withUrl(`${env.signalRUrl}/hubs/app`, {
      accessTokenFactory: () => getAccessToken() ?? '',
    })
    .configureLogging(LogLevel.Warning)
    .withServerTimeout(30_000)
    .build()

  const notifyRubricBatchCompleted = (payload: RubricBatchCompletedPayload) => {
    payload = normalizeAiEvent(payload) as RubricBatchCompletedPayload
    const rubricListeners = hubGlobals.__rubricCompletedListeners
    if (rubricListeners) {
      rubricListeners.forEach(listener => listener(payload ?? { totalCount: 0, successCount: 0, rubrics: [] }))
    }
  }

  const notifyEssayBatchCompleted = (payload: EssayBatchCompletedPayload) => {
    const normalized = normalizeAiEvent(payload)
    if (normalized.type.includes('RUBRIC')) return
    payload = normalized
    const essayListeners = hubGlobals.__essayCompletedListeners
    if (essayListeners) {
      essayListeners.forEach(listener => listener(payload ?? {}))
    }
  }

  const handleGenericNotificationPayload = (eventName: string, payload: any) => {
    const eventId = payload?.eventId ?? payload?.EventId ?? ''
    if (eventId) {
      listeners.forEach(listener => listener(eventId))
    }
    const rawData = payload?.data ?? payload?.Data ?? payload?.notification?.data ?? payload?.Notification?.Data ?? payload
    const type = String(payload?.type ?? payload?.Type ?? rawData?.type ?? rawData?.Type ?? '').toUpperCase()
    const hasAssignment = Boolean(
      rawData?.assignmentId || rawData?.assignment_id || rawData?.AssignmentId ||
      payload?.assignmentId || payload?.assignment_id || payload?.AssignmentId
    )
    if (hasAssignment || type.includes('GRADING') || type.includes('ESSAY') || type.includes('SUBMISSION') || type.includes('RUBRIC')) {
      if (type.includes('RUBRIC')) {
        notifyRubricBatchCompleted(normalizeAiEvent(payload) as RubricBatchCompletedPayload)
      } else if (type.includes('GRADING') || type.includes('ESSAY') || type.includes('SUBMISSION') ||
        eventName.endsWith('GradingCompleted')) {
        notifyEssayBatchCompleted(normalizeAiEvent(payload))
      }
    }
  }

  hub.on('NotificationsChanged', (p) => handleGenericNotificationPayload('NotificationsChanged', p))
  hub.on('ReceiveNotification', (p) => handleGenericNotificationPayload('ReceiveNotification', p))
  hub.on('NotificationReceived', (p) => handleGenericNotificationPayload('NotificationReceived', p))
  hub.on('SubmissionGradingCompleted', (p) => handleGenericNotificationPayload('SubmissionGradingCompleted', p))
  hub.on('EssayGradingCompleted', (p) => handleGenericNotificationPayload('EssayGradingCompleted', p))
  hub.on('SubmissionEssayGradingCompleted', (p) => handleGenericNotificationPayload('SubmissionEssayGradingCompleted', p))

  hub.on('AccountLocked', (payload: { message?: string }) => {
    stoppedForAuth = true
    endSessionForLockedAccount(payload?.message)
  })

  hub.on('TuitionChanged',(payload: { classId?: string }) => {
    if (payload?.classId) tuitionListeners.forEach(listener => listener(payload.classId!))
  })

  hub.on('ChatChanged', (payload: ChatChangedPayload) => {
    chatListeners.forEach(listener => listener(payload ?? {}))
  })

  hub.on('ChatReadChanged', (payload: { eventId?: string }) => {
    const eventId = payload?.eventId ?? ''
    chatReadListeners.forEach(listener => listener(eventId))
  })

  hub.on('RubricBatchCompleted', (payload: any) => {
    notifyRubricBatchCompleted(payload)
  })
  hub.on('EssayBatchCompleted', (p) => {
    notifyEssayBatchCompleted(p)
  })
  hub.on('EssayBatchGradingCompleted', (p) => {
    notifyEssayBatchCompleted(p)
  })
  hub.on('BatchEssayGradingCompleted', (p) => {
    notifyEssayBatchCompleted(p)
  })
  hub.on('AiGradingBatchCompleted', (p) => {
    notifyEssayBatchCompleted(p)
  })
  hub.on('TeacherBatchGradingCompleted', (p) => {
    notifyEssayBatchCompleted(p)
  })

  hub.onclose(async error => {
    logger.warn('connection_closed', { error })
    if (stoppedForAuth || !getAccessToken()) return
    if (error && /401|403|Unauthorized/i.test(String(error))) {
      stoppedForAuth = true
      return
    }
    await scheduleReconnect()
  })

  return hub
}

async function scheduleReconnect() {
  if (stoppedForAuth || !getAccessToken()) return
  if (shouldPause()) return
  const delay = nextDelay()
  await new Promise(resolve => setTimeout(resolve, delay))
  if (stoppedForAuth || shouldPause() || !getAccessToken()) return
  await startAppHub()
}

export function subscribeInboxChanged(listener: InboxListener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function subscribeTuitionChanged(listener: (classId: string) => void) {
  tuitionListeners.add(listener)
  return () => { tuitionListeners.delete(listener) }
}

export function subscribeChatChanged(listener: ChatListener) {
  chatListeners.add(listener)
  return () => {
    chatListeners.delete(listener)
  }
}

export function subscribeChatReadChanged(listener: ChatReadListener) {
  chatReadListeners.add(listener)
  return () => {
    chatReadListeners.delete(listener)
  }
}

export function subscribeAppHubStarted(listener: HubStartedListener) {
  hubStartedListeners.add(listener)
  return () => {
    hubStartedListeners.delete(listener)
  }
}

export function isAppHubConnected() {
  return connection?.state === HubConnectionState.Connected
}

export function getAppHubStartCount() {
  return connectionStarts
}

export function resetAppHubForTests() {
  connection = null
  startChain = Promise.resolve()
  listeners = new Set()
  chatListeners = new Set()
  tuitionListeners = new Set()
  chatReadListeners = new Set()
  hubStartedListeners = new Set()
  reconnectAttempt = 0
  stoppedForAuth = false
  connectionStarts = 0
}

export function startAppHub() {
  startChain = startChain.then(async () => {
    if (!getAccessToken()) return
    stoppedForAuth = false
    if (connection?.state === HubConnectionState.Connected) return
    if (!connection) connection = await createConnection()
    if (connection.state === HubConnectionState.Disconnected) {
      connectionStarts += 1
      reconnectAttempt = 0
      const reconnect = connectionStarts > 1
      await connection.start()
      hubStartedListeners.forEach(listener => listener({ reconnect }))
    }
  }).catch(async error => {
    logger.error('connection_start_failed', { error })
    if (stoppedForAuth) return
    if (/401|403|Unauthorized/i.test(String(error))) {
      stoppedForAuth = true
      return
    }
    await scheduleReconnect()
  })
  return startChain
}

export function stopAppHub() {
  startChain = startChain.then(async () => {
    stoppedForAuth = true
    if (connection) {
      const current = connection
      connection = null
      await current.stop()
    }
  }).catch(() => undefined)
  return startChain
}

export function subscribeRubricBatchCompleted(listener: RubricBatchCompletedListener) {
  let rubricCompletedListeners = hubGlobals.__rubricCompletedListeners
  if (!rubricCompletedListeners) {
    rubricCompletedListeners = new Set()
    hubGlobals.__rubricCompletedListeners = rubricCompletedListeners
  }
  rubricCompletedListeners.add(listener)
  return () => rubricCompletedListeners.delete(listener)
}

export function subscribeEssayBatchCompleted(listener: EssayBatchCompletedListener) {
  let essayCompletedListeners = hubGlobals.__essayCompletedListeners
  if (!essayCompletedListeners) {
    essayCompletedListeners = new Set()
    hubGlobals.__essayCompletedListeners = essayCompletedListeners
  }
  essayCompletedListeners.add(listener)
  return () => essayCompletedListeners.delete(listener)
}

export function getAppHubConnection() {
  return connection
}
