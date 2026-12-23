import { useEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'

/** Draws one page into the canvas at the given CSS width once it comes near the visible area. */
export function PdfCanvas({ document, number, width, root, label }: { document: PDFDocumentProxy; number: number; width: number; root: HTMLElement | null; label: string }) {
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
