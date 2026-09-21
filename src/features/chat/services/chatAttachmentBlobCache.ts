import { fetchChatAttachmentContent } from '../api/chat.api'

const MAX_IDLE_ENTRIES = 40

type CacheEntry = {
  url?: string
  refs: number
  inflight?: Promise<string>
  lastUsed: number
}

const entries = new Map<string, CacheEntry>()

export function peekChatAttachmentObjectUrl(attachmentId: string) {
  return entries.get(attachmentId)?.url
}

export function retainChatAttachmentObjectUrl(attachmentId: string): Promise<string> {
  let entry = entries.get(attachmentId)
  if (!entry) {
    entry = { refs: 0, lastUsed: Date.now() }
    entries.set(attachmentId, entry)
  }
  entry.refs += 1
  entry.lastUsed = Date.now()
  if (entry.url) return Promise.resolve(entry.url)
  if (!entry.inflight) {
    entry.inflight = fetchChatAttachmentContent(attachmentId)
      .then(blob => {
        const url = URL.createObjectURL(blob)
        const current = entries.get(attachmentId)
        if (!current) {
          URL.revokeObjectURL(url)
          throw new Error('Attachment cache was cleared.')
        }
        current.url = url
        current.inflight = undefined
        current.lastUsed = Date.now()
        return url
      })
      .catch(error => {
        const current = entries.get(attachmentId)
        if (current) {
          current.inflight = undefined
          if (current.refs <= 0 && !current.url) entries.delete(attachmentId)
        }
        throw error
      })
  }
  return entry.inflight
}

export function releaseChatAttachmentObjectUrl(attachmentId: string) {
  const entry = entries.get(attachmentId)
  if (!entry) return
  entry.refs = Math.max(0, entry.refs - 1)
  entry.lastUsed = Date.now()
  evictIdleEntries()
}

export function clearChatAttachmentBlobCache() {
  for (const entry of entries.values()) {
    if (entry.url) URL.revokeObjectURL(entry.url)
  }
  entries.clear()
}

function evictIdleEntries() {
  const idle = [...entries.entries()].filter(([, entry]) => entry.refs === 0 && entry.url && !entry.inflight)
  if (idle.length <= MAX_IDLE_ENTRIES) return
  idle.sort((left, right) => left[1].lastUsed - right[1].lastUsed)
  const extra = idle.length - MAX_IDLE_ENTRIES
  for (let index = 0; index < extra; index += 1) {
    const [id, entry] = idle[index]
    if (entry.url) URL.revokeObjectURL(entry.url)
    entries.delete(id)
  }
}
