import { useEffect, useMemo, useState } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { message } from 'antd'
import { fetchChatAttachmentContent, fetchChatAttachments, fetchChatLinks } from '../../api/chat.api'
import { chatQueryKeys } from '../../hooks/chatQueryKeys'
import { useChatAttachmentObjectUrl } from '../../hooks/useChatAttachmentObjectUrl'
import {
  collectLoadedLibrary,
  formatMediaDayLabel,
  mapAttachmentListItem,
  mapChatLinkListItem,
  mediaDayKey,
  resolveLibraryPreviewGroup,
} from '../../services/chatMapper'
import type { ChatConversation, ChatFile, ChatLibraryItem, ChatLibraryLink } from '../../types/chat.types'
import { formatChatClock } from '../../utils/chat.utils'
import { formatLinkShortDate } from '../../utils/chatLinks'
import { ChatImageViewer, type ChatGalleryImage } from '../thread/ChatImageViewer'
import { ChatBackIcon, ChatLinkIcon, ChatSearchIcon } from '../thread/ChatIcons'

const PREVIEW_IMAGES = 8
const PREVIEW_FILES = 5
const PREVIEW_LINKS = 3
const FILE_TYPES: ChatFile['type'][] = ['pdf', 'doc', 'xls', 'ppt', 'txt', 'zip', 'rar']

type LibraryTab = 'images' | 'files' | 'links'

interface ChatMediaLibraryProps {
  conversation: ChatConversation
  active?: boolean
}

export function ChatMediaLibrary({ conversation, active = true }: ChatMediaLibraryProps) {
  const [browsing, setBrowsing] = useState(false)
  const [tab, setTab] = useState<LibraryTab>('images')
  const [sender, setSender] = useState('')
  const [day, setDay] = useState('')
  const [fileType, setFileType] = useState('')
  const [fileQuery, setFileQuery] = useState('')
  const [linkQuery, setLinkQuery] = useState('')
  const [activeId, setActiveId] = useState<string | null>(null)

  useEffect(() => {
    setBrowsing(false)
    setTab('images')
    setSender('')
    setDay('')
    setFileType('')
    setFileQuery('')
    setLinkQuery('')
    setActiveId(null)
  }, [conversation.id])

  const imagePreviewQuery = useQuery({
    queryKey: chatQueryKeys.attachmentsPreview(conversation.id, 'Image'),
    queryFn: async () => {
      const result = await fetchChatAttachments(conversation.id, {
        mediaKind: 'Image',
        limit: PREVIEW_IMAGES,
      })
      return {
        items: result.items.map(mapAttachmentListItem),
        hasMore: result.hasMore,
      }
    },
    enabled: Boolean(conversation.id) && active,
  })
  const filePreviewQuery = useQuery({
    queryKey: chatQueryKeys.attachmentsPreview(conversation.id, 'File'),
    queryFn: async () => {
      const result = await fetchChatAttachments(conversation.id, {
        mediaKind: 'File',
        limit: PREVIEW_FILES,
      })
      return {
        items: result.items.map(mapAttachmentListItem),
        hasMore: result.hasMore,
      }
    },
    enabled: Boolean(conversation.id) && active,
  })
  const linkPreviewQuery = useQuery({
    queryKey: chatQueryKeys.linksPreview(conversation.id),
    queryFn: async () => {
      const result = await fetchChatLinks(conversation.id, { limit: PREVIEW_LINKS })
      return {
        items: result.items.map(mapChatLinkListItem),
        hasMore: result.hasMore,
      }
    },
    enabled: Boolean(conversation.id) && active,
  })

  const loadedLibrary = useMemo(() => collectLoadedLibrary(conversation), [conversation])
  const imagePreview = resolveLibraryPreviewGroup({
    queryItems: imagePreviewQuery.data?.items,
    hasMore: imagePreviewQuery.data?.hasMore,
    isPending: imagePreviewQuery.isPending,
    isError: imagePreviewQuery.isError,
    fallback: loadedLibrary.images,
    limit: PREVIEW_IMAGES,
  })
  const filePreview = resolveLibraryPreviewGroup({
    queryItems: filePreviewQuery.data?.items,
    hasMore: filePreviewQuery.data?.hasMore,
    isPending: filePreviewQuery.isPending,
    isError: filePreviewQuery.isError,
    fallback: loadedLibrary.files,
    limit: PREVIEW_FILES,
  })
  const linkPreview = resolveLibraryPreviewGroup({
    queryItems: linkPreviewQuery.data?.items,
    hasMore: linkPreviewQuery.data?.hasMore,
    isPending: linkPreviewQuery.isPending,
    isError: linkPreviewQuery.isError,
    fallback: loadedLibrary.links,
    limit: PREVIEW_LINKS,
  })
  const previewImages = imagePreview.items
  const previewFiles = filePreview.items
  const previewLinks = linkPreview.items
  const showAllImages = imagePreview.showAll
  const showAllFiles = filePreview.showAll
  const showAllLinks = linkPreview.showAll
  const previewSettled = imagePreview.settled && filePreview.settled && linkPreview.settled

  const imageQuery = useInfiniteQuery({
    queryKey: chatQueryKeys.attachments(conversation.id, 'Image'),
    enabled: browsing && active,
    initialPageParam: undefined as number | undefined,
    queryFn: async ({ pageParam }) => {
      const result = await fetchChatAttachments(conversation.id, {
        mediaKind: 'Image',
        beforeSequence: pageParam,
      })
      return {
        items: result.items.map(mapAttachmentListItem),
        hasMore: result.hasMore,
        nextBeforeSequence: result.nextBeforeSequence ?? undefined,
      }
    },
    getNextPageParam: last => (last.hasMore ? last.nextBeforeSequence : undefined),
  })

  const fileQueryPages = useInfiniteQuery({
    queryKey: chatQueryKeys.attachments(conversation.id, 'File'),
    enabled: browsing && active,
    initialPageParam: undefined as number | undefined,
    queryFn: async ({ pageParam }) => {
      const result = await fetchChatAttachments(conversation.id, {
        mediaKind: 'File',
        beforeSequence: pageParam,
      })
      return {
        items: result.items.map(mapAttachmentListItem),
        hasMore: result.hasMore,
        nextBeforeSequence: result.nextBeforeSequence ?? undefined,
      }
    },
    getNextPageParam: last => (last.hasMore ? last.nextBeforeSequence : undefined),
  })

  const linkQueryPages = useInfiniteQuery({
    queryKey: chatQueryKeys.links(conversation.id),
    enabled: browsing && active,
    initialPageParam: undefined as number | undefined,
    queryFn: async ({ pageParam }) => {
      const result = await fetchChatLinks(conversation.id, { beforeSequence: pageParam })
      return {
        items: result.items.map(mapChatLinkListItem),
        hasMore: result.hasMore,
        nextBeforeSequence: result.nextBeforeSequence ?? undefined,
      }
    },
    getNextPageParam: last => (last.hasMore ? last.nextBeforeSequence : undefined),
  })

  const allImages = useMemo(
    () => imageQuery.data?.pages.flatMap(page => page.items) ?? [],
    [imageQuery.data],
  )
  const allFiles = useMemo(
    () => fileQueryPages.data?.pages.flatMap(page => page.items) ?? [],
    [fileQueryPages.data],
  )
  const allLinks = useMemo(
    () => linkQueryPages.data?.pages.flatMap(page => page.items) ?? [],
    [linkQueryPages.data],
  )

  const sourceImages = allImages
  const sourceFiles = allFiles
  const sourceLinks = allLinks

  const filteredImages = useMemo(
    () => sourceImages.filter(item => matchSenderDay(item, sender, day)),
    [sourceImages, sender, day],
  )
  const filteredFiles = useMemo(
    () => sourceFiles.filter(item => {
      if (!matchSenderDay(item, sender, day)) return false
      if (fileType && item.type !== fileType) return false
      if (fileQuery.trim() && !item.name.toLowerCase().includes(fileQuery.trim().toLowerCase())) return false
      return true
    }),
    [sourceFiles, sender, day, fileType, fileQuery],
  )
  const filteredLinks = useMemo(
    () => sourceLinks.filter(item => {
      if (!matchSenderDay(item, sender, day)) return false
      const q = linkQuery.trim().toLowerCase()
      if (q && !`${item.title} ${item.host} ${item.url}`.toLowerCase().includes(q)) return false
      return true
    }),
    [sourceLinks, sender, day, linkQuery],
  )

  const imageGroups = useMemo(() => groupByDay(filteredImages), [filteredImages])
  const fileGroups = useMemo(() => groupByDay(filteredFiles), [filteredFiles])
  const linkGroups = useMemo(() => groupByDay(filteredLinks), [filteredLinks])
  const senders = useMemo(
    () => unique(
      sourceImages.concat(sourceFiles)
        .map(item => item.senderName)
        .concat(sourceLinks.map(item => item.senderName))
        .filter(Boolean),
    ),
    [sourceImages, sourceFiles, sourceLinks],
  )
  const days = useMemo(
    () => unique(
      sourceImages.concat(sourceFiles)
        .map(item => mediaDayKey(item.sentAt))
        .concat(sourceLinks.map(item => mediaDayKey(item.sentAt)))
        .filter(Boolean),
    ),
    [sourceImages, sourceFiles, sourceLinks],
  )

  const viewerImages = browsing
    ? allImages.map(toGallery)
    : previewImages.map(toGallery)

  const openAll = (nextTab: LibraryTab) => {
    setTab(nextTab)
    setBrowsing(true)
  }

  if (browsing) {
    return (
      <div className="chat-media-all">
        <div className="chat-media-all-head">
          <button type="button" className="chat-media-back" onClick={() => setBrowsing(false)} aria-label="Quay lại">
            <ChatBackIcon />
          </button>
          <div className="chat-media-tabs" role="tablist">
            <button type="button" className={tab === 'images' ? 'is-active' : ''} onClick={() => setTab('images')}>Ảnh</button>
            <button type="button" className={tab === 'files' ? 'is-active' : ''} onClick={() => setTab('files')}>Files</button>
            <button type="button" className={tab === 'links' ? 'is-active' : ''} onClick={() => setTab('links')}>Links</button>
          </div>
        </div>
        {tab === 'files' ? (
          <label className="chat-media-search">
            <ChatSearchIcon />
            <input
              value={fileQuery}
              onChange={event => setFileQuery(event.target.value)}
              placeholder="Tìm kiếm File"
            />
          </label>
        ) : null}
        {tab === 'links' ? (
          <label className="chat-media-search">
            <ChatSearchIcon />
            <input
              value={linkQuery}
              onChange={event => setLinkQuery(event.target.value)}
              placeholder="Tìm kiếm link"
            />
          </label>
        ) : null}
        <div className="chat-media-filters">
          {tab === 'files' ? (
            <select value={fileType} onChange={event => setFileType(event.target.value)} aria-label="Loại">
              <option value="">Loại</option>
              {FILE_TYPES.map(type => (
                <option key={type} value={type}>{type.toUpperCase()}</option>
              ))}
            </select>
          ) : null}
          <select value={sender} onChange={event => setSender(event.target.value)} aria-label="Người gửi">
            <option value="">Người gửi</option>
            {senders.map(name => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
          <select value={day} onChange={event => setDay(event.target.value)} aria-label="Ngày gửi">
            <option value="">Ngày gửi</option>
            {days.map(key => (
              <option key={key} value={key}>{formatMediaDayLabel(`${key}T00:00:00`)}</option>
            ))}
          </select>
        </div>
        {tab === 'images' ? (
          imageQuery.isLoading ? <p className="chat-empty">Đang tải…</p> : imageGroups.length === 0 ? (
            <p className="chat-empty">Chưa có ảnh.</p>
          ) : (
            imageGroups.map(group => (
              <section key={group.label} className="chat-media-day">
                <h4>{group.label}</h4>
                <div className="chat-media-all-grid">
                  {group.items.map(item => (
                    <button
                      key={item.attachmentId}
                      type="button"
                      className="chat-media-all-thumb"
                      onClick={() => setActiveId(item.attachmentId)}
                      aria-label={item.name}
                    >
                      <LibraryThumb attachmentId={item.attachmentId} name={item.name} />
                    </button>
                  ))}
                </div>
              </section>
            ))
          )
        ) : tab === 'files' ? (
          fileQueryPages.isLoading ? <p className="chat-empty">Đang tải…</p> : fileGroups.length === 0 ? (
            <p className="chat-empty">Chưa có file.</p>
          ) : (
            fileGroups.map(group => (
              <section key={group.label} className="chat-media-day">
                <h4>{group.label}</h4>
                {group.items.map(item => (
                  <LibraryFileRow key={item.attachmentId} item={item} />
                ))}
              </section>
            ))
          )
        ) : linkQueryPages.isLoading ? <p className="chat-empty">Đang tải…</p> : linkGroups.length === 0 ? (
          <p className="chat-empty">Chưa có link.</p>
        ) : (
          linkGroups.map(group => (
            <section key={group.label} className="chat-media-day">
              <h4>{group.label}</h4>
              {group.items.map(item => (
                <LibraryLinkRow key={item.messageLinkId} item={item} />
              ))}
            </section>
          ))
        )}
        {tab === 'images' && imageQuery.hasNextPage ? (
          <button type="button" className="chat-media-more" onClick={() => void imageQuery.fetchNextPage()}>
            Tải thêm
          </button>
        ) : null}
        {tab === 'files' && fileQueryPages.hasNextPage ? (
          <button type="button" className="chat-media-more" onClick={() => void fileQueryPages.fetchNextPage()}>
            Tải thêm
          </button>
        ) : null}
        {tab === 'links' && linkQueryPages.hasNextPage ? (
          <button type="button" className="chat-media-more" onClick={() => void linkQueryPages.fetchNextPage()}>
            Tải thêm
          </button>
        ) : null}
        {activeId ? (
          <ChatImageViewer
            title={conversation.name}
            images={viewerImages}
            activeAttachmentId={activeId}
            onActiveChange={setActiveId}
            onClose={() => setActiveId(null)}
          />
        ) : null}
      </div>
    )
  }

  return (
    <div className="chat-media-preview">
      {previewImages.length > 0 ? (
        <section className="chat-media-block">
          <h4>Ảnh</h4>
          <div className="chat-media-preview-grid">
            {previewImages.map(item => (
              <button
                key={item.attachmentId}
                type="button"
                className="chat-media-preview-thumb"
                onClick={() => setActiveId(item.attachmentId)}
                aria-label={item.name}
              >
                <LibraryThumb attachmentId={item.attachmentId} name={item.name} />
              </button>
            ))}
          </div>
          {showAllImages ? (
            <button type="button" className="chat-media-all-btn" onClick={() => openAll('images')}>Xem tất cả</button>
          ) : null}
        </section>
      ) : null}
      {previewFiles.length > 0 ? (
        <section className="chat-media-block">
          <h4>File</h4>
          {previewFiles.map(item => (
            <LibraryFileRow key={item.attachmentId} item={item} />
          ))}
          {showAllFiles ? (
            <button type="button" className="chat-media-all-btn" onClick={() => openAll('files')}>Xem tất cả</button>
          ) : null}
        </section>
      ) : null}
      {previewLinks.length > 0 ? (
        <section className="chat-media-block">
          <h4>Link</h4>
          {previewLinks.map(item => (
            <LibraryLinkRow key={item.messageLinkId} item={item} />
          ))}
          {showAllLinks ? (
            <button type="button" className="chat-media-all-btn" onClick={() => openAll('links')}>Xem tất cả</button>
          ) : null}
        </section>
      ) : null}
      {previewSettled && previewImages.length === 0 && previewFiles.length === 0 && previewLinks.length === 0 ? (
        <>
          <p className="chat-empty">Chưa có ảnh, file hoặc link.</p>
          <button type="button" className="chat-media-all-btn" onClick={() => openAll('images')}>Xem tất cả</button>
        </>
      ) : null}
      {activeId ? (
        <ChatImageViewer
          title={conversation.name}
          images={viewerImages}
          activeAttachmentId={activeId}
          onActiveChange={setActiveId}
          onClose={() => setActiveId(null)}
        />
      ) : null}
    </div>
  )
}

function LibraryThumb({ attachmentId, name }: { attachmentId: string; name: string }) {
  const src = useChatAttachmentObjectUrl(attachmentId)
  if (!src) return <span className="chat-media-thumb-fallback">{name}</span>
  return <img src={src} alt="" />
}

function LibraryFileRow({ item }: { item: ChatLibraryItem }) {
  const [downloading, setDownloading] = useState(false)
  const download = async () => {
    if (downloading) return
    setDownloading(true)
    try {
      const blob = await fetchChatAttachmentContent(item.attachmentId)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = item.name
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      void message.error('Không tải được tệp.')
    } finally {
      setDownloading(false)
    }
  }
  return (
    <button type="button" className="chat-media-file" onClick={() => { void download() }} disabled={downloading}>
      <span className={`chat-file-icon chat-file-icon--${item.type ?? 'doc'}`}>{item.type ?? 'doc'}</span>
      <span className="chat-media-file-body">
        <b>{item.name}</b>
        <small>{item.size}</small>
      </span>
    </button>
  )
}

function LibraryLinkRow({ item }: { item: ChatLibraryLink }) {
  return (
    <button
      type="button"
      className="chat-media-link"
      onClick={() => window.open(item.url, '_blank', 'noopener,noreferrer')}
    >
      <span className="chat-media-link-icon" aria-hidden="true"><ChatLinkIcon /></span>
      <span className="chat-media-link-body">
        <b>{item.title}</b>
        <small>{item.host}</small>
      </span>
      <span className="chat-media-link-date">{formatLinkShortDate(item.sentAt)}</span>
    </button>
  )
}

function toGallery(item: ChatLibraryItem): ChatGalleryImage {
  const sent = item.sentAt ? new Date(item.sentAt) : undefined
  return {
    attachmentId: item.attachmentId,
    name: item.name,
    senderName: item.senderName,
    time: sent ? formatChatClock(sent) : '',
    date: formatMediaDayLabel(item.sentAt),
  }
}

function matchSenderDay(item: { senderName: string; sentAt: string }, sender: string, day: string) {
  if (sender && item.senderName !== sender) return false
  if (day && mediaDayKey(item.sentAt) !== day) return false
  return true
}

function groupByDay<T extends { sentAt: string }>(items: T[]) {
  const groups: { label: string; items: T[] }[] = []
  for (const item of items) {
    const label = formatMediaDayLabel(item.sentAt)
    const last = groups.at(-1)
    if (!last || last.label !== label) groups.push({ label, items: [item] })
    else last.items.push(item)
  }
  return groups
}

function unique(values: string[]) {
  return [...new Set(values)]
}
