import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { PdfCanvas } from './PdfCanvas'
import type { PdfPageSize } from '../../hooks/usePdfFromBlob'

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

