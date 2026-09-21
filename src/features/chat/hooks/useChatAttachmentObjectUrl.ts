import { useEffect, useState } from 'react'
import {
  peekChatAttachmentObjectUrl,
  releaseChatAttachmentObjectUrl,
  retainChatAttachmentObjectUrl,
} from '../services/chatAttachmentBlobCache'

export function useChatAttachmentObjectUrl(attachmentId: string | undefined, previewUrl?: string) {
  const [src, setSrc] = useState<string | undefined>(
    previewUrl || (attachmentId ? peekChatAttachmentObjectUrl(attachmentId) : undefined),
  )

  useEffect(() => {
    if (previewUrl) {
      setSrc(previewUrl)
      return
    }
    if (!attachmentId) {
      setSrc(undefined)
      return
    }
    let cancelled = false
    setSrc(peekChatAttachmentObjectUrl(attachmentId))
    void retainChatAttachmentObjectUrl(attachmentId)
      .then(url => {
        if (!cancelled) setSrc(url)
      })
      .catch(() => {
        if (!cancelled) setSrc(undefined)
      })
    return () => {
      cancelled = true
      releaseChatAttachmentObjectUrl(attachmentId)
    }
  }, [attachmentId, previewUrl])

  return src
}
