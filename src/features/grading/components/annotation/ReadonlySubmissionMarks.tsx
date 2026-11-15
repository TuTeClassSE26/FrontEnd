import { useEffect, useState } from 'react'
import type { BlockNoteAnnotation, ImageAnnotation, SubmissionAnnotation } from '../../types/submissionAnnotation.types'
import { isImageAnnotation } from '../../utils/annotationGeometry'
import { usePdfDocument } from '../../hooks/usePdfDocument'
import './readonly-submission-marks.css'

export interface ReadonlyReviewLayer {
  layerKey: string
  pageIndex: number
  annotations: unknown
}

export interface ReadonlyReviewFile {
  attachmentId: string
  originalName: string
  contentType: string
  kind: string
  url: string
  previewUrl?: string | null
  layers?: ReadonlyReviewLayer[] | null
}

export function readStoredAnnotations(value: unknown): SubmissionAnnotation[] {
  const rows = Array.isArray(value) ? value : []
  return rows.filter((item): item is SubmissionAnnotation => {
    if (!item || typeof item !== 'object') return false
    const type = (item as { type?: unknown }).type
    return type === 'stroke' || type === 'shape' || type === 'note' || type === 'block_note'
  })
}

function pageAnnotations(file: ReadonlyReviewFile, pageIndex: number): ImageAnnotation[] {
  const layer = (file.layers ?? []).find(item => item.pageIndex === pageIndex || item.layerKey === String(pageIndex))
  return readStoredAnnotations(layer?.annotations).filter(isImageAnnotation)
}

function blockNotes(file: ReadonlyReviewFile): BlockNoteAnnotation[] {
  return (file.layers ?? [])
    .flatMap(layer => readStoredAnnotations(layer.annotations))
    .filter((item): item is BlockNoteAnnotation => item.type === 'block_note')
    .sort((a, b) => a.blockIndex - b.blockIndex)
}

function MarkLayer({ items }: { items: ImageAnnotation[] }) {
  if (!items.length) return null
  return (
    <>
      <svg className="readonly-submission-marks__layer" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden>
        {items.map(item => {
          if (item.type === 'stroke') {
            return <polyline key={item.id} points={item.points.map(point => `${point.x * 1000},${point.y * 1000}`).join(' ')} fill="none" stroke={item.color} strokeWidth={item.width * 1000} strokeLinecap="round" strokeLinejoin="round" opacity={item.tool === 'highlight' ? 0.42 : 1} />
          }
          if (item.type === 'shape') {
            const left = Math.min(item.x1, item.x2) * 1000
            const top = Math.min(item.y1, item.y2) * 1000
            const shapeWidth = Math.abs(item.x2 - item.x1) * 1000
            const shapeHeight = Math.abs(item.y2 - item.y1) * 1000
            if (item.shape === 'line') return <line key={item.id} x1={item.x1 * 1000} y1={item.y1 * 1000} x2={item.x2 * 1000} y2={item.y2 * 1000} stroke={item.color} strokeWidth={item.width * 1000} strokeLinecap="round" />
            if (item.shape === 'rect') return <rect key={item.id} x={left} y={top} width={shapeWidth} height={shapeHeight} fill="none" stroke={item.color} strokeWidth={item.width * 1000} />
            return <ellipse key={item.id} cx={left + shapeWidth / 2} cy={top + shapeHeight / 2} rx={shapeWidth / 2} ry={shapeHeight / 2} fill="none" stroke={item.color} strokeWidth={item.width * 1000} />
          }
          return null
        })}
      </svg>
      {items.filter(item => item.type === 'note').map(item => (
        <div key={item.id} className="readonly-submission-marks__note" style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%` }}>
          {item.text}
        </div>
      ))}
    </>
  )
}

function MarkedImage({ src, alt, marks }: { src: string; alt: string; marks: ImageAnnotation[] }) {
  return (
    <div className="readonly-submission-marks__page">
      <img src={src} alt={alt} draggable={false} />
      <MarkLayer items={marks} />
    </div>
  )
}

function MarkedPdf({ url, file }: { url: string; file: ReadonlyReviewFile }) {
  const [bytes, setBytes] = useState<Uint8Array | null>(null)
  const [failed, setFailed] = useState(false)
  const pdf = usePdfDocument(bytes)

  useEffect(() => {
    let cancelled = false
    setBytes(null)
    setFailed(false)
    void fetch(url)
      .then(response => {
        if (!response.ok) throw new Error('Không tải được tệp.')
        return response.arrayBuffer()
      })
      .then(buffer => {
        if (!cancelled) setBytes(new Uint8Array(buffer))
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => { cancelled = true }
  }, [url])

  if (failed) {
    return <a className="readonly-submission-marks__link" href={url} target="_blank" rel="noreferrer">{file.originalName}</a>
  }
  const document = pdf.document
  if (!document || pdf.isLoading) {
    return <p className="readonly-submission-marks__status">{pdf.error || 'Đang tải bài làm...'}</p>
  }

  return (
    <div className="readonly-submission-marks__pages">
      {Array.from({ length: pdf.numPages }, (_, index) => (
        <PdfSheet key={`${file.attachmentId}-${index}`} pdf={document} page={index + 1} marks={pageAnnotations(file, index)} />
      ))}
    </div>
  )
}

function PdfSheet({ pdf, page, marks }: { pdf: NonNullable<ReturnType<typeof usePdfDocument>['document']>; page: number; marks: ImageAnnotation[] }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let cancelled = false
    setSrc('')
    void (async () => {
      const pdfPage = await pdf.getPage(page)
      const viewport = pdfPage.getViewport({ scale: 1.5 })
      const canvas = window.document.createElement('canvas')
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      const context = canvas.getContext('2d')
      if (context) await pdfPage.render({ canvas, canvasContext: context, viewport }).promise
      if (!cancelled && context) setSrc(canvas.toDataURL('image/png'))
    })()
    return () => { cancelled = true }
  }, [page, pdf])

  if (!src) return <p className="readonly-submission-marks__status">Đang tải trang {page}...</p>
  return <MarkedImage src={src} alt={`Trang ${page}`} marks={marks} />
}

function FileMarks({ file }: { file: ReadonlyReviewFile }) {
  const notes = blockNotes(file)
  const viewUrl = file.kind === 'images' ? file.url : file.previewUrl || file.url
  return (
    <figure className="readonly-submission-marks__file">
      <figcaption>{file.originalName}</figcaption>
      {file.kind === 'images' ? (
        <MarkedImage src={file.url} alt={file.originalName} marks={pageAnnotations(file, 0)} />
      ) : file.kind === 'docx_preview' && !file.previewUrl ? (
        <a className="readonly-submission-marks__link" href={file.url} target="_blank" rel="noreferrer">{file.originalName}</a>
      ) : (
        <MarkedPdf url={viewUrl} file={file} />
      )}
      {notes.length > 0 && (
        <ol className="readonly-submission-marks__blocks">
          {notes.map(note => (
            <li key={note.id}>Khối {note.blockIndex + 1}: {note.text}</li>
          ))}
        </ol>
      )}
    </figure>
  )
}

export function ReadonlySubmissionMarks({ files }: { files: ReadonlyReviewFile[] }) {
  if (!files.length) return null
  return (
    <div className="readonly-submission-marks">
      {files.map(file => <FileMarks key={file.attachmentId} file={file} />)}
    </div>
  )
}
