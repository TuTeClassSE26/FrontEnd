const HTTP_URL_PATTERN = /https?:\/\/[^\s<>"'`]+/gi

export type ChatTextSegment =
  | { type: 'text'; value: string }
  | { type: 'link'; value: string }

export function isSafeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export function splitTextWithLinks(text: string): ChatTextSegment[] {
  if (!text) return []
  const segments: ChatTextSegment[] = []
  const pattern = new RegExp(HTTP_URL_PATTERN.source, 'gi')
  let lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(text)) !== null) {
    const raw = match[0].replace(/[),.;!?]+$/g, '')
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: text.slice(lastIndex, match.index) })
    }
    if (isSafeHttpUrl(raw)) {
      segments.push({ type: 'link', value: raw })
      lastIndex = match.index + raw.length
      pattern.lastIndex = lastIndex
    } else {
      segments.push({ type: 'text', value: match[0] })
      lastIndex = match.index + match[0].length
    }
  }
  if (lastIndex < text.length) {
    segments.push({ type: 'text', value: text.slice(lastIndex) })
  }
  return segments
}

export function linkDisplayMeta(url: string): { title: string; host: string } {
  try {
    const parsed = new URL(url)
    const host = parsed.hostname
    const last = parsed.pathname.split('/').filter(Boolean).at(-1)
    let title = host
    if (last) {
      try {
        title = decodeURIComponent(last)
      } catch {
        title = last
      }
    }
    return { title, host }
  } catch {
    return { title: url, host: '' }
  }
}

export function formatLinkShortDate(iso?: string) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function pinPreviewLabel(item: { mediaLabel?: string | null; preview?: string | null }): string {
  if (item.mediaLabel === 'Link' && item.preview) {
    return `Link · ${item.preview}`
  }
  return item.preview || item.mediaLabel || 'Tin nhắn'
}
