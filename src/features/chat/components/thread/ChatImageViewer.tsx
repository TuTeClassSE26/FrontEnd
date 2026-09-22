import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { message } from 'antd'
import { fetchChatAttachmentContent } from '../../api/chat.api'
import {
  releaseChatAttachmentObjectUrl,
  retainChatAttachmentObjectUrl,
} from '../../services/chatAttachmentBlobCache'
import { chatAvatarColor, chatInitials } from '../../utils/chat.utils'
import {
  ChatChevronDownIcon,
  ChatChevronUpIcon,
  ChatCloseIcon,
  ChatDownloadIcon,
  ChatSidebarIcon,
} from './ChatIcons'

export interface ChatGalleryImage {
  attachmentId: string
  name: string
  senderName: string
  time: string
  date: string
  previewUrl?: string
}

interface ChatImageViewerProps {
  title: string
  images: ChatGalleryImage[]
  activeAttachmentId: string
  onActiveChange: (attachmentId: string) => void
  onClose: () => void
}

const DESKTOP_QUERY = '(min-width: 761px)'

function isDesktop() {
  return typeof window !== 'undefined' && window.matchMedia(DESKTOP_QUERY).matches
}

export function ChatImageViewer({
  title,
  images,
  activeAttachmentId,
  onActiveChange,
  onClose,
}: ChatImageViewerProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const urlsRef = useRef(new Map<string, string>())
  const retainedIdsRef = useRef(new Set<string>())
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [downloading, setDownloading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(isDesktop)

  const index = images.findIndex(item => item.attachmentId === activeAttachmentId)
  const current = index >= 0 ? images[index] : undefined
  const grouped = useMemo(() => {
    const groups: { date: string; items: ChatGalleryImage[] }[] = []
    for (const item of images) {
      const last = groups.at(-1)
      if (!last || last.date !== item.date) groups.push({ date: item.date, items: [item] })
      else last.items.push(item)
    }
    return groups
  }, [images])

  useEffect(() => {
    if (index < 0) onClose()
  }, [index, onClose])

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus()
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (images.length === 0) return
      if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        event.preventDefault()
        const next = (index <= 0 ? images.length : index) - 1
        onActiveChange(images[next].attachmentId)
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault()
        onActiveChange(images[(index + 1) % images.length].attachmentId)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [images, index, onActiveChange, onClose])

  useEffect(() => {
    const cache = urlsRef.current
    let cancelled = false
    const ids = sidebarOpen
      ? images.map(item => item.attachmentId)
      : current ? [current.attachmentId] : []

    const load = async (id: string, previewUrl?: string) => {
      if (cache.has(id)) return
      if (previewUrl) {
        cache.set(id, previewUrl)
        setUrls(currentUrls => ({ ...currentUrls, [id]: previewUrl }))
        return
      }
      try {
        const objectUrl = await retainChatAttachmentObjectUrl(id)
        retainedIdsRef.current.add(id)
        if (cancelled) return
        cache.set(id, objectUrl)
        setUrls(currentUrls => ({ ...currentUrls, [id]: objectUrl }))
      } catch {
        return
      }
    }

    void Promise.all(ids.map(id => {
      const item = images.find(image => image.attachmentId === id)
      return load(id, item?.previewUrl)
    }))

    return () => {
      cancelled = true
    }
  }, [current, images, sidebarOpen])

  useEffect(() => () => {
    retainedIdsRef.current.forEach(id => releaseChatAttachmentObjectUrl(id))
    retainedIdsRef.current.clear()
    urlsRef.current.clear()
  }, [])

  useEffect(() => {
    if (!sidebarOpen) return
    document.querySelector('.chat-image-viewer-thumb.is-active')?.scrollIntoView({ block: 'nearest' })
  }, [activeAttachmentId, sidebarOpen])

  if (!current) return null

  const go = (delta: number) => {
    if (images.length === 0) return
    const next = (index + delta + images.length) % images.length
    onActiveChange(images[next].attachmentId)
  }

  const download = async () => {
    if (downloading) return
    setDownloading(true)
    try {
      const cached = urls[current.attachmentId]
      const href = cached ?? URL.createObjectURL(await fetchChatAttachmentContent(current.attachmentId))
      const link = document.createElement('a')
      link.href = href
      link.download = current.name
      link.click()
      if (!cached) URL.revokeObjectURL(href)
    } catch {
      void message.error('Không tải được ảnh.')
    } finally {
      setDownloading(false)
    }
  }

  const src = urls[current.attachmentId]
  const viewer = (
    <div
      ref={dialogRef}
      className={`chat-image-viewer${sidebarOpen ? ' is-sidebar-open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
    >
      <header className="chat-image-viewer-head">
        <h2>{title}</h2>
        <button type="button" className="chat-image-viewer-icon" onClick={onClose} aria-label="Đóng">
          <ChatCloseIcon />
        </button>
      </header>
      <div className="chat-image-viewer-body">
        <div className="chat-image-viewer-stage">
          {src ? (
            <img src={src} alt={current.name} className="chat-image-viewer-photo" />
          ) : (
            <div className="chat-image-viewer-loading">Đang tải ảnh…</div>
          )}
          {images.length > 1 ? (
            <div className="chat-image-viewer-nav">
              <button type="button" className="chat-image-viewer-nav-btn" onClick={() => go(-1)} aria-label="Ảnh trước">
                <ChatChevronUpIcon />
              </button>
              <button type="button" className="chat-image-viewer-nav-btn" onClick={() => go(1)} aria-label="Ảnh sau">
                <ChatChevronDownIcon />
              </button>
            </div>
          ) : null}
          <div className="chat-image-viewer-footer">
            <div className="chat-image-viewer-meta">
              <span
                className="chat-image-viewer-avatar"
                style={{ background: chatAvatarColor(current.senderName) }}
              >
                {chatInitials(current.senderName)}
              </span>
              <div>
                <b>{current.senderName}</b>
                <small>{current.time} · {current.date}</small>
              </div>
            </div>
            <div className="chat-image-viewer-tools">
              <button
                type="button"
                className="chat-image-viewer-icon"
                onClick={() => { void download() }}
                disabled={downloading}
                title="Tải xuống"
                aria-label={`Tải ${current.name}`}
              >
                <ChatDownloadIcon />
              </button>
              <button
                type="button"
                className={`chat-image-viewer-icon${sidebarOpen ? ' is-active' : ''}`}
                onClick={() => setSidebarOpen(open => !open)}
                aria-pressed={sidebarOpen}
                title={sidebarOpen ? 'Ẩn danh sách ảnh' : 'Hiện danh sách ảnh'}
                aria-label={sidebarOpen ? 'Ẩn danh sách ảnh' : 'Hiện danh sách ảnh'}
              >
                <ChatSidebarIcon />
              </button>
            </div>
          </div>
        </div>
        {sidebarOpen ? (
          <aside className="chat-image-viewer-side" aria-label="Danh sách ảnh">
            {grouped.map(group => (
              <section key={group.date} className="chat-image-viewer-group">
                <h3>{group.date}</h3>
                {group.items.map(item => {
                  const thumb = urls[item.attachmentId]
                  const active = item.attachmentId === current.attachmentId
                  return (
                    <button
                      key={item.attachmentId}
                      type="button"
                      className={`chat-image-viewer-thumb${active ? ' is-active' : ''}`}
                      onClick={() => onActiveChange(item.attachmentId)}
                      aria-current={active}
                      aria-label={item.name}
                    >
                      {thumb ? <img src={thumb} alt="" /> : <span>{item.name}</span>}
                    </button>
                  )
                })}
              </section>
            ))}
          </aside>
        ) : null}
      </div>
    </div>
  )

  return createPortal(viewer, document.body)
}
