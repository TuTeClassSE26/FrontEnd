import { useEffect, useState } from 'react'
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = pdfWorker

export function usePdfDocument(bytes: Uint8Array | null) {
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null)
  const [numPages, setNumPages] = useState(0)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!bytes) {
      setDocument(null)
      setNumPages(0)
      setError('')
      setIsLoading(false)
      return
    }

    let cancelled = false
    setIsLoading(true)
    setError('')
    setDocument(null)
    setNumPages(0)
    const task = getDocument({ data: bytes.slice() })
    void task.promise
      .then((pdf) => {
        if (cancelled) return
        setDocument(pdf)
        setNumPages(pdf.numPages)
        setIsLoading(false)
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        setDocument(null)
        setNumPages(0)
        setError(reason instanceof Error ? reason.message : 'Không đọc được PDF.')
        setIsLoading(false)
      })

    return () => {
      cancelled = true
      void task.destroy()
    }
  }, [bytes])

  return { document, numPages, error, isLoading }
}
