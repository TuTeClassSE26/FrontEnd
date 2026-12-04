import { useEffect, useState } from 'react'
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = pdfWorker

export interface PdfPageSize { width: number; height: number }

/** Opens a PDF blob with pdf.js and reads page sizes (in CSS pixels at 100%); `maxPages` limits how many are read. */
export function usePdfFromBlob(blob: Blob | undefined, maxPages = Infinity) {
  const [state, setState] = useState<{ document: PDFDocumentProxy | null; sizes: PdfPageSize[]; error: string }>({ document: null, sizes: [], error: '' })

  useEffect(() => {
    if (!blob) return
    let cancelled = false
    let destroy: (() => Promise<void>) | undefined
    setState({ document: null, sizes: [], error: '' })
    void blob.arrayBuffer().then(async (buffer) => {
      if (cancelled) return
      const task = getDocument({ data: new Uint8Array(buffer) })
      destroy = () => task.destroy()
      const pdf = await task.promise
      const sizes: PdfPageSize[] = []
      for (let number = 1; number <= Math.min(pdf.numPages, maxPages); number++) {
        const viewport = (await pdf.getPage(number)).getViewport({ scale: PDF_CSS_SCALE })
        sizes.push({ width: viewport.width, height: viewport.height })
      }
      if (!cancelled) setState({ document: pdf, sizes, error: '' })
    }).catch((reason: unknown) => {
      if (!cancelled) setState({ document: null, sizes: [], error: reason instanceof Error ? reason.message : 'Không đọc được PDF.' })
    })
    return () => { cancelled = true; void destroy?.() }
  }, [blob, maxPages])

  return state
}

/** PDF points are 1/72 inch; at 100% a browser shows them at 96 dpi, like Chrome's own viewer. */
export const PDF_CSS_SCALE = 96 / 72
