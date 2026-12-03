import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import type { PdfPageSize } from '../../hooks/usePdfFromBlob'

/** Draws one page into the canvas at the given CSS width once it comes near the visible area. */
function PdfCanvas({ document, number, width, root, label }: { document: PDFDocumentProxy; number: number; width: number; root: HTMLElement | null; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [near, setNear] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const target = canvas.current
    if (!target || near) return
    if (typeof IntersectionObserver === 'undefined') { setNear(true); return }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setNear(true) }, { root, rootMargin: '800px 0px' })
    observer.observe(target)
    return () => observer.disconnect()
  }, [near, root])

  useEffect(() => {
    if (!near) return
    let active = true
    let task: RenderTask | undefined
    void document.getPage(number).then(async (page) => {
      const target = canvas.current
      if (!active || !target) return
      const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width })
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      target.width = Math.ceil(viewport.width * ratio)
      target.height = Math.ceil(viewport.height * ratio)
      task = page.render({ canvas: target, viewport, transform: [ratio, 0, 0, ratio, 0, 0] })
      await task.promise
    }).catch((reason: unknown) => {
      if (active && !(reason instanceof Error && reason.name === 'RenderingCancelledException')) setFailed(true)
    })
    return () => { active = false; task?.cancel() }
  }, [document, near, number, width])

  return failed
    ? <div className="material-viewer__page-error" role="alert">Không hiển thị được trang {number}.</div>
    : <canvas ref={canvas} aria-label={label} />
}

export interface PdfDocumentHandle { goTo: (page: number) => void }

interface PdfDocumentViewProps {
  document: PDFDocumentProxy
  sizes: PdfPageSize[]
  /** 1 = 100% (same size as the browser's own PDF viewer). */
  zoom: number
  showThumbnails: boolean
  currentPage: number
  onPageChange: (page: number) => void
  /** The zoom that makes the first page as wide as the reading area. */
  onFitZoom: (zoom: number) => void
}

const FIT_MAX_WIDTH = 1000
const PAGE_GAP = 16
const THUMB_WIDTH = 104

export const PdfDocumentView = forwardRef<PdfDocumentHandle, PdfDocumentViewProps>(function PdfDocumentView(
  { document, sizes, zoom, showThumbnails, currentPage, onPageChange, onFitZoom }, handle) {
  const scroller = useRef<HTMLDivElement>(null)
  const thumbs = useRef<HTMLElement>(null)
  const pages = useRef<(HTMLDivElement | null)[]>([])
  const [scrollRoot, setScrollRoot] = useState<HTMLDivElement | null>(null)
  const [thumbRoot, setThumbRoot] = useState<HTMLElement | null>(null)

  useImperativeHandle(handle, () => ({
    goTo: (page) => pages.current[page - 1]?.scrollIntoView({ block: 'start' }),
  }), [])

  // Fit the page width to the reading area (capped so text stays readable on wide screens).
  useEffect(() => {
    const area = scroller.current
    const first = sizes[0]
    if (!area || !first) return
    const fit = () => onFitZoom(Math.max(0.25, Math.min(area.clientWidth - 48, FIT_MAX_WIDTH) / first.width))
    fit()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(fit)
    observer.observe(area)
    return () => observer.disconnect()
  }, [onFitZoom, sizes, showThumbnails])

  // The current page is the one crossing the middle of the reading area.
  const trackPage = () => {
    const area = scroller.current
    if (!area) return
    const middle = area.scrollTop + area.clientHeight / 2
    let page = 1
    pages.current.forEach((element, index) => { if (element && element.offsetTop <= middle) page = index + 1 })
    if (page !== currentPage) onPageChange(page)
  }

  // Keep the active thumbnail in view while reading.
  useEffect(() => {
    const active = thumbs.current?.querySelector<HTMLElement>(`[data-thumb="${currentPage}"]`)
    active?.scrollIntoView?.({ block: 'nearest' })
  }, [currentPage])

  return <div className="material-viewer__pdf">
    {showThumbnails && <nav ref={(element) => { thumbs.current = element; setThumbRoot(element) }} className="material-viewer__thumbs" aria-label="Các trang">
      {sizes.map((_, index) => <button type="button" key={index} data-thumb={index + 1}
        className={'material-viewer__thumb' + (currentPage === index + 1 ? ' is-active' : '')}
        aria-label={`Đến trang ${index + 1}`} aria-current={currentPage === index + 1 ? 'page' : undefined}
        onClick={() => { pages.current[index]?.scrollIntoView({ block: 'start' }); onPageChange(index + 1) }}>
        <span className="material-viewer__thumb-paper" style={{ width: THUMB_WIDTH, height: Math.round(THUMB_WIDTH * sizes[index].height / sizes[index].width) }}>
          <PdfCanvas document={document} number={index + 1} width={THUMB_WIDTH} root={thumbRoot} label={`Ảnh thu nhỏ trang ${index + 1}`} />
        </span>
        <span>{index + 1}</span>
      </button>)}
    </nav>}
    <div ref={(element) => { scroller.current = element; setScrollRoot(element) }} className="material-viewer__scroll" onScroll={trackPage} tabIndex={0} aria-label="Nội dung tài liệu">
      <div className="material-viewer__pages" style={{ gap: PAGE_GAP }}>
        {sizes.map((size, index) => {
          const width = Math.round(size.width * zoom)
          return <div key={index} ref={(element) => { pages.current[index] = element }} className="material-viewer__page"
            style={{ width, height: Math.round(size.height * zoom) }} data-page={index + 1}>
            <PdfCanvas document={document} number={index + 1} width={width} root={scrollRoot} label={`Trang ${index + 1}`} />
          </div>
        })}
      </div>
    </div>
  </div>
})

