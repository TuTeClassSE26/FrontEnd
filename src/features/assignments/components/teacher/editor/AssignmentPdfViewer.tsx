import { useEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import { useAssignmentPdf } from '../../../hooks/teacher/useAssignmentPdf'

function PdfPage({ document, number }: { document: PDFDocumentProxy; number: number }) {
  const container = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [width, setWidth] = useState(500)
  const [error, setError] = useState(false)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(100, Math.floor(entry.contentRect.width))))
    if (container.current) observer.observe(container.current)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    let active = true
    let render: RenderTask | undefined
    void document.getPage(number).then(async (page) => {
      if (!active || !canvas.current) return
      const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width })
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const target = canvas.current
      target.width = Math.ceil(viewport.width * ratio)
      target.height = Math.ceil(viewport.height * ratio)
      target.style.width = `${viewport.width}px`
      target.style.height = `${viewport.height}px`
      render = page.render({ canvas: target, viewport, transform: [ratio, 0, 0, ratio, 0, 0] })
      await render.promise
    }).catch((reason: unknown) => {
      if (active && !(reason instanceof Error && reason.name === 'RenderingCancelledException')) setError(true)
    })
    return () => { active = false; render?.cancel() }
  }, [document, number, width])
  return <div ref={container} className="assignment-pdf-page">
    {error ? <p role="alert">Không thể hiển thị trang {number}.</p> : <canvas ref={canvas} aria-label={`Trang ${number} đề gốc`} />}
    <small>Trang {number}</small>
  </div>
}

export function AssignmentPdfViewer({ url }: { url: string }) {
  const { document, error } = useAssignmentPdf(url)
  if (error) return <p role="alert">{error}</p>
  if (!document) return <p role="status">Đang tải đề gốc…</p>
  return <div className="assignment-pdf-pages" aria-label="Tài liệu PDF đề gốc">{Array.from({ length: document.numPages }, (_, index) => <PdfPage key={index} document={document} number={index + 1} />)}</div>
}
