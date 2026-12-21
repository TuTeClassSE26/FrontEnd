import type { ChatChangedPayload } from '@/services/realtime/appHubConnection'

const COALESCE_MS = 1000

export type ChatAlertBatchItem = {
  conversationId: string
  afterSequence: number
  latestSequence: number
}

type PendingItem = ChatAlertBatchItem & { timer?: number }

const pending = new Map<string, PendingItem>()
const ready: ChatAlertBatchItem[] = []
const watermarks = new Map<string, number>()
let baselineReady = false
let suppressUntil = 0
let flushHandler: ((items: ChatAlertBatchItem[]) => void) | null = null

export function setChatAlertFlushHandler(handler: ((items: ChatAlertBatchItem[]) => void) | null) {
  flushHandler = handler
}

export function markChatAlertBaseline() {
  baselineReady = true
}

export function hasChatAlertBaseline() {
  return baselineReady
}

export function markChatCatchUp() {
  suppressUntil = Date.now() + 2000
}

export function noteChatSequence(conversationId: string, sequence: number) {
  if (!conversationId || sequence <= 0) return
  const current = watermarks.get(conversationId) ?? 0
  if (sequence > current) watermarks.set(conversationId, sequence)
}

export function cancelChatAlert(conversationId: string) {
  const item = pending.get(conversationId)
  if (item?.timer) window.clearTimeout(item.timer)
  pending.delete(conversationId)
}

export function resetChatAlerts() {
  for (const item of pending.values()) {
    if (item.timer) window.clearTimeout(item.timer)
  }
  pending.clear()
  ready.length = 0
  watermarks.clear()
  baselineReady = false
  suppressUntil = 0
  flushHandler = null
}

export function enqueueChatAlert(payload: ChatChangedPayload) {
  const conversationId = payload.conversationId
  if (!conversationId) return

  const changeType = payload.changeType ?? 'message-created'
  if (changeType === 'access-changed') {
    cancelChatAlert(conversationId)
    return
  }
  if (changeType !== 'message-created') return

  const latestSequence = payload.latestSequence ?? 0
  if (!baselineReady || Date.now() < suppressUntil) {
    noteChatSequence(conversationId, latestSequence)
    return
  }

  // Chưa có mốc cho hội thoại này (chưa từng nhận tin trong phiên) thì chỉ lấy đúng tin vừa đến,
  // nếu không tin đầu tiên của mỗi hội thoại sẽ không bao giờ được báo.
  const afterSequence = watermarks.get(conversationId) ?? Math.max(latestSequence - 1, 0)
  if (latestSequence <= 0) return

  let item = pending.get(conversationId)
  if (!item) {
    item = { conversationId, afterSequence, latestSequence }
    pending.set(conversationId, item)
  }
  if (latestSequence > item.latestSequence) item.latestSequence = latestSequence
  // Gom theo cửa sổ cố định từ tin đầu tiên, không đếm lại mỗi tin để thông báo không bị trễ dần.
  if (item.timer) return
  item.timer = window.setTimeout(() => {
    pending.delete(conversationId)
    ready.push({
      conversationId: item!.conversationId,
      afterSequence: item!.afterSequence,
      latestSequence: item!.latestSequence,
    })
    if (pending.size === 0) {
      const batch = ready.splice(0)
      flushHandler?.(batch)
    }
  }, COALESCE_MS)
}
