import { useEffect, useState } from 'react'
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl

export function useAssignmentPdf(url: string) {
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    setDocument(null); setError('')
    const task = getDocument({ url })
    void task.promise.then((pdf) => { if (active) setDocument(pdf) }).catch(() => {
      if (active) setError('Không đọc được PDF. Hãy chọn lại file hoặc mở tài liệu riêng.')
    })
    return () => { active = false; void task.destroy() }
  }, [url])
  return { document, error }
}
