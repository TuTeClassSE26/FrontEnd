import { HubConnection, HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr'
import { env } from '@/config/env.config'
import { getAccessToken } from '@/services/auth/tokenStorage'

import type { Rubric } from '@/features/grading'

type InboxListener = (eventId: string) => void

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
  status?: 'COMPLETED' | 'FAILED' | string
  completedCount?: number
  totalCount?: number
}

type RubricBatchCompletedListener = (payload: RubricBatchCompletedPayload) => void
type EssayBatchCompletedListener = (payload: EssayBatchCompletedPayload) => void

const reconnectDelays = [
  () => 0 + Math.random() * 2000,
  () => 2000 + Math.random() * 3000,
  () => 10000 + Math.random() * 5000,
  () => 30000 + Math.random() * 30000,
]

let connection: HubConnection | null = null
let startChain: Promise<void> = Promise.resolve()
let listeners = new Set<InboxListener>()
let rubricCompletedListeners = new Set<RubricBatchCompletedListener>()
let essayCompletedListeners = new Set<EssayBatchCompletedListener>()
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

  hub.on('NotificationsChanged', (payload: { eventId?: string }) => {
    const eventId = payload?.eventId ?? ''
    listeners.forEach(listener => listener(eventId))
  })

  const handleCompleted = (payload: RubricBatchCompletedPayload) => {
    rubricCompletedListeners.forEach(listener => listener(payload))
  }

  hub.on('RubricBatchCompleted', handleCompleted)
  hub.on('rubricBatchCompleted', handleCompleted)

  const handleEssayBatch = (payload: EssayBatchCompletedPayload) => {
    essayCompletedListeners.forEach(listener => listener(payload))
  }

  hub.on('EssayBatchCompleted', handleEssayBatch)
  hub.on('essayBatchCompleted', handleEssayBatch)
  hub.on('BatchGradeCompleted', handleEssayBatch)
  hub.on('batchGradeCompleted', handleEssayBatch)

  hub.onclose(async error => {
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

export function subscribeRubricBatchCompleted(listener: RubricBatchCompletedListener) {
  rubricCompletedListeners.add(listener)
  return () => {
    rubricCompletedListeners.delete(listener)
  }
}

export function subscribeEssayBatchCompleted(listener: EssayBatchCompletedListener) {
  essayCompletedListeners.add(listener)
  return () => {
    essayCompletedListeners.delete(listener)
  }
}

export function getAppHubStartCount() {
  return connectionStarts
}

export function resetAppHubForTests() {
  connection = null
  startChain = Promise.resolve()
  listeners = new Set()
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
      await connection.start()
    }
  }).catch(async error => {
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

export function getAppHubConnection() {
  return connection
}
