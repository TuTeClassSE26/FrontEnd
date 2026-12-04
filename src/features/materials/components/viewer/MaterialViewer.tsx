import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useQuery } from '@tanstack/react-query'
import { Alert, Button, ConfigProvider, Spin, message } from 'antd'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { materialsApi, previewKind } from '../../materials.api'
import type { LearningMaterial, MaterialPreviewKind } from '../../materials.api'
import { usePdfFromBlob } from '../../hooks/usePdfFromBlob'
import { PdfDocumentView, type PdfDocumentHandle } from './PdfDocumentView'
import { nextZoom, ViewerToolbar } from './ViewerToolbar'
import './materialViewer.css'

export type PreviewableMaterial = Pick<LearningMaterial, 'materialId' | 'title' | 'fileName' | 'kind'> & { fileSize?: number }

interface MaterialViewerProps {
  /** The file to show; null keeps the viewer closed. */
  material: PreviewableMaterial | null
  onClose: () => void
}

/** Full-screen, Drive-like viewer for images, videos and PDFs; downloading stays a secondary action. */
export function MaterialViewer({ material, onClose }: MaterialViewerProps) {
  if (!material || typeof document === 'undefined') return null
  const kind = previewKind(material)
  if (!kind) return null
  return createPortal(<ViewerShell key={material.materialId} material={material} kind={kind} onClose={onClose} />, document.body)
}

/** Prints the file from a hidden frame so the page itself is not printed. */
function printFile(url: string, kind: MaterialPreviewKind, name: string) {
  const frame = document.createElement('iframe')
  frame.className = 'material-viewer__print-frame'
  frame.setAttribute('aria-hidden', 'true')
  frame.title = 'In ' + name
  const fallback = () => window.open(url, '_blank', 'noopener')
  frame.onload = () => {
    try { frame.contentWindow?.focus(); frame.contentWindow?.print() } catch { fallback() }
  }
  if (kind === 'image') {
    frame.srcdoc = `<!doctype html><title>${name.replace(/[<&]/g, '')}</title><style>@page{margin:12mm}body{margin:0;display:flex;justify-content:center}img{max-width:100%;max-height:100vh;object-fit:contain}</style><img src="${url}">`
  } else frame.src = url
  document.body.append(frame)
  setTimeout(() => frame.remove(), 60_000)
}

function ViewerShell({ material, kind, onClose }: { material: PreviewableMaterial; kind: MaterialPreviewKind; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const pdfView = useRef<PdfDocumentHandle>(null)
  const name = material.title || material.fileName || 'Tài liệu'
  const file = useQuery({
    queryKey: ['learning-material-file', material.materialId],
    queryFn: () => materialsApi.fetchFile(material),
    staleTime: 5 * 60 * 1000,
    gcTime: 60 * 1000,
    retry: false,
  })
  const pdf = usePdfFromBlob(kind === 'pdf' ? file.data : undefined)
  const [url, setUrl] = useState<string | null>(null)
  const [zoom, setZoom] = useState<number | null>(null)
  const [fitZoom, setFitZoom] = useState(1)
  const [page, setPage] = useState(1)
  const [thumbnails, setThumbnails] = useState(() => typeof window === 'undefined' || window.innerWidth >= 768)
  const [fullscreen, setFullscreen] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null)
  const effectiveZoom = zoom ?? fitZoom

  useEffect(() => {
    if (!file.data) return
    const next = URL.createObjectURL(file.data)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file.data])

  // Lock the page behind the viewer and give focus to the viewer while it is open.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    root.current?.focus()
    return () => { document.body.style.overflow = overflow; previous?.focus?.() }
  }, [])

  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === root.current)
    document.addEventListener('fullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      if (document.fullscreenElement === root.current) void document.exitFullscreen?.().catch(() => {})
    }
  }, [])

  const goTo = (target: number) => { setPage(target); pdfView.current?.goTo(target) }
  const pageCount = kind === 'pdf' ? pdf.sizes.length : 0
  const changeZoom = (value: number | 'fit') => setZoom(value === 'fit' ? null : value)
  const onFitZoom = useCallback((value: number) => setFitZoom(value), [])

  // Fit an image inside the reading area without enlarging small pictures.
  const fitImage = useCallback((size: { width: number; height: number }) => {
    const area = root.current?.querySelector<HTMLElement>('.material-viewer__scroll')
    if (!area) return
    setFitZoom(Math.min(1, (area.clientWidth - 48) / size.width, (area.clientHeight - 48) / size.height))
  }, [])
  useEffect(() => {
    if (!imageSize || typeof ResizeObserver === 'undefined') return
    const area = root.current?.querySelector<HTMLElement>('.material-viewer__scroll')
    if (!area) return
    const observer = new ResizeObserver(() => fitImage(imageSize))
    observer.observe(area)
    return () => observer.disconnect()
  }, [fitImage, imageSize])

  const download = async () => {
    if (downloading) return
    setDownloading(true)
    try { await materialsApi.download(material, file.data) }
    catch (error) { message.error(getApiErrorMessage(error, 'Không tải được tài liệu.')) }
    finally { setDownloading(false) }
  }

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    else void root.current?.requestFullscreen?.().catch(() => message.info('Trình duyệt không cho phép chế độ toàn màn hình.'))
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && !document.fullscreenElement) {
      // Let open menus close first.
      if ((event.target as HTMLElement).closest('.ant-dropdown')) return
      event.stopPropagation(); onClose(); return
    }
    const zoomable = kind !== 'video'
    if (zoomable && (event.ctrlKey || event.metaKey) && (event.key === '+' || event.key === '=')) { event.preventDefault(); setZoom(nextZoom(effectiveZoom, 1)) }
    else if (zoomable && (event.ctrlKey || event.metaKey) && event.key === '-') { event.preventDefault(); setZoom(nextZoom(effectiveZoom, -1)) }
    else if (kind === 'pdf' && pageCount && (event.key === 'PageDown' || event.key === 'PageUp') && !(event.target instanceof HTMLInputElement)) {
      event.preventDefault(); goTo(Math.min(pageCount, Math.max(1, page + (event.key === 'PageDown' ? 1 : -1))))
    } else if (event.key === 'Tab') {
      // Keep keyboard focus inside the viewer.
      const focusables = Array.from(root.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input, [tabindex="0"], video') ?? [])
      if (!focusables.length) return
      const first = focusables[0], last = focusables[focusables.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
  }

  const failure = file.isError ? getApiErrorMessage(file.error, 'Không mở được tài liệu.') : pdf.error ? 'Không đọc được file PDF. Bạn vẫn có thể tải về để xem.' : ''
  const loading = !failure && (!url || (kind === 'pdf' && !pdf.document))

  return <div ref={root} className="material-viewer" role="dialog" aria-modal="true" aria-label={'Xem ' + name} tabIndex={-1} onKeyDown={onKeyDown}>
    <ConfigProvider getPopupContainer={() => root.current ?? document.body}>
      <ViewerToolbar name={name} kind={kind} page={page} pageCount={pageCount} onGoTo={goTo}
        zoom={effectiveZoom} canZoom={kind !== 'video' && !loading && !failure} onZoom={changeZoom}
        fitLabel={kind === 'pdf' ? 'Vừa chiều rộng' : 'Vừa màn hình'}
        thumbnails={kind === 'pdf' && pageCount > 1 ? thumbnails : null} onToggleThumbnails={() => setThumbnails(value => !value)}
        fullscreen={fullscreen} onToggleFullscreen={toggleFullscreen}
        onDownload={() => void download()} downloading={downloading}
        onPrint={kind !== 'video' && url ? () => printFile(url, kind, name) : null}
        onClose={onClose} />
      <div className="material-viewer__body" onClick={event => { if (event.target === event.currentTarget) onClose() }}>
        {failure ? <div className="material-viewer__center">
          <Alert type="error" showIcon title={failure} action={<span className="material-viewer__error-actions">
            {file.isError && <Button size="small" onClick={() => void file.refetch()}>Thử lại</Button>}
            <Button size="small" onClick={() => void download()}>Tải về</Button>
          </span>} />
        </div>
          : loading ? <div className="material-viewer__center material-viewer__loading" role="status"><Spin size="large" /><span>Đang mở tài liệu…</span></div>
          : kind === 'pdf' && pdf.document ? <PdfDocumentView ref={pdfView} document={pdf.document} sizes={pdf.sizes} zoom={effectiveZoom}
              showThumbnails={thumbnails && pageCount > 1} currentPage={page} onPageChange={setPage} onFitZoom={onFitZoom} />
          : kind === 'image' ? <div className="material-viewer__scroll" tabIndex={0} aria-label="Nội dung ảnh"
              onClick={event => { if (event.target === event.currentTarget) onClose() }}>
              <img className="material-viewer__image" src={url!} alt={name}
                style={imageSize ? { width: Math.round(imageSize.width * effectiveZoom) } : { visibility: 'hidden' }}
                onLoad={event => {
                  const size = { width: event.currentTarget.naturalWidth || 1, height: event.currentTarget.naturalHeight || 1 }
                  setImageSize(size); fitImage(size)
                }} />
            </div>
          : <div className="material-viewer__center"><video className="material-viewer__video" src={url!} controls autoPlay={false} aria-label={name} /></div>}
      </div>
    </ConfigProvider>
  </div>
}
