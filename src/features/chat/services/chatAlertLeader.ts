const CHANNEL_PREFIX = 'tuteclass-chat-alerts:'
const HEARTBEAT_MS = 2000
const STALE_MS = 6000

type ChannelMessage =
  | { type: 'hello' | 'heartbeat'; tabId: string; focused: boolean; at: number }
  | { type: 'bye'; tabId: string }

type TabState = { focused: boolean; at: number }

export type ChatAlertLeader = {
  isLeader: () => boolean
  dispose: () => void
}

export function createChatAlertLeader(userId: string): ChatAlertLeader {
  const tabId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  const tabs = new Map<string, TabState>()
  let channel: BroadcastChannel | null = null
  let heartbeat: number | undefined
  let supported = typeof BroadcastChannel !== 'undefined'

  const publish = (message: ChannelMessage) => {
    try {
      channel?.postMessage(message)
    } catch {
      supported = false
    }
  }

  const snapshot = (): TabState => ({
    focused: typeof document !== 'undefined' && document.hasFocus() && document.visibilityState === 'visible',
    at: Date.now(),
  })

  const prune = (now: number) => {
    for (const [id, state] of tabs) {
      if (now - state.at > STALE_MS) tabs.delete(id)
    }
  }

  const isLeader = () => {
    if (!supported) {
      return typeof document === 'undefined' ? false : document.hasFocus()
    }
    const now = Date.now()
    prune(now)
    tabs.set(tabId, snapshot())
    const entries = [...tabs.entries()]
    const focused = entries.filter(([, state]) => state.focused)
    const pool = focused.length > 0 ? focused : entries
    pool.sort(([left], [right]) => left.localeCompare(right))
    return pool[0]?.[0] === tabId
  }

  if (supported) {
    try {
      channel = new BroadcastChannel(`${CHANNEL_PREFIX}${userId}`)
      channel.onmessage = event => {
        const payload = event.data as ChannelMessage
        if (!payload?.tabId || payload.tabId === tabId) return
        if (payload.type === 'bye') {
          tabs.delete(payload.tabId)
          return
        }
        tabs.set(payload.tabId, { focused: payload.focused, at: payload.at })
      }
      publish({ type: 'hello', tabId, ...snapshot() })
      heartbeat = window.setInterval(() => {
        publish({ type: 'heartbeat', tabId, ...snapshot() })
      }, HEARTBEAT_MS)
    } catch {
      supported = false
      channel = null
    }
  }

  return {
    isLeader,
    dispose: () => {
      if (heartbeat) window.clearInterval(heartbeat)
      publish({ type: 'bye', tabId })
      channel?.close()
      channel = null
      tabs.clear()
    },
  }
}
