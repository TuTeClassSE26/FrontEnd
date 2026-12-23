import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { materialExtension, materialsApi, previewKind } from '../materials.api'
import type { LearningMaterial } from '../materials.api'
import { usePdfFromBlob } from '../hooks/usePdfFromBlob'
import { PdfCanvas } from './viewer/PdfCanvas'

/** Files above this size keep their icon so the library stays light. */
export const THUMBNAIL_MAX_BYTES = 10 * 1024 * 1024

interface MaterialThumbnailProps {
  material: Pick<LearningMaterial, 'materialId' | 'title' | 'fileName' | 'kind' | 'fileSize'>
  /** What the card shows when there is no preview (icon and file type). */
  fallback: ReactNode
}

/** Shows the top of a PDF's first page or the image itself once the card scrolls into view. */
export function MaterialThumbnail({ material, fallback }: MaterialThumbnailProps) {
  const kind = previewKind(material)
  const supported = (kind === 'image' || kind === 'pdf') && material.fileSize > 0 && material.fileSize <= THUMBNAIL_MAX_BYTES
  const frame = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const target = frame.current
    if (!supported || !target) return
    setWidth(target.clientWidth)
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); return }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect() } }, { rootMargin: '200px' })
    observer.observe(target)
    return () => observer.disconnect()
  }, [supported])

  useEffect(() => {
    const target = frame.current
    if (!supported || !target || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))
    observer.observe(target)
    return () => observer.disconnect()
  }, [supported])

  // Same cache entry as the viewer, so opening the card does not download the file again.
  const file = useQuery({
    queryKey: ['learning-material-file', material.materialId],
    queryFn: () => materialsApi.fetchFile(material),
    enabled: supported && visible,
    staleTime: 5 * 60 * 1000,
    retry: false,
  })
  const pdf = usePdfFromBlob(kind === 'pdf' ? file.data : undefined, 1)
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (kind !== 'image' || !file.data) return
    const next = URL.createObjectURL(file.data)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file.data, kind])

  const format = materialExtension(material.fileName || material.title).toUpperCase()
  // Card frames are about 290px wide; use that until the frame has been measured.
  const drawWidth = width || 290
  const ready = kind === 'image' ? Boolean(url) : Boolean(pdf.document)
  const failed = file.isError || Boolean(pdf.error)

  if (!supported) return <>{fallback}</>
  return <div ref={frame} className={'material-thumb' + (ready && !failed ? ' is-ready' : !failed ? ' is-loading' : '')}>
    {failed || !ready ? <div className="material-thumb__fallback">{fallback}</div>
      : kind === 'image' ? <img className="material-thumb__img" src={url!} alt={'Xem trước ' + material.title} draggable={false} />
      : <div className="material-thumb__paper">
          <PdfCanvas document={pdf.document!} number={1} width={drawWidth} root={null} label={'Xem trước trang 1 của ' + material.title} />
        </div>}
    {ready && !failed && format && <span className="material-thumb__badge">{format}</span>}
  </div>
}
