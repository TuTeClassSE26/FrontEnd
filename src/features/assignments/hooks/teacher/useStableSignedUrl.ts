import { useRef } from 'react'

const fileKey = (url: string) => {
  try {
    const parsed = new URL(url, window.location.origin)
    return `${parsed.origin}${parsed.pathname}`
  } catch {
    return url
  }
}

/**
 * Presigned storage links get a new signature every time the review is refetched (tab focus, reconnect,
 * rubric sync). Keep the first link while it still points at the same file so the PDF frame/viewer is not
 * reloaded on every refresh; a different file (path) switches to the new link.
 */
export function useStableSignedUrl(url: string | null | undefined): string | null {
  const ref = useRef<string | null>(null)
  const next = url || null
  if (!next) ref.current = null
  else if (!ref.current || fileKey(ref.current) !== fileKey(next)) ref.current = next
  return ref.current
}
