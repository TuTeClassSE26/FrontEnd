import { useEffect, useRef, useState } from 'react'
import type { AnnotationTool, ImageAnnotation } from '../../types/submissionAnnotation.types'
import type { DocxPreviewImageDto } from '../../types/docxPreview.types'
import { isImageAnnotation } from '../../utils/annotationGeometry'
import { AnnotationCanvas } from '../annotation/AnnotationCanvas'

interface Props {
  image: DocxPreviewImageDto
  compact?: boolean
  tool: AnnotationTool
  penColor: string
  highlightColor: string
  annotations: ImageAnnotation[]
  onChange: (items: ImageAnnotation[]) => void
}

export function AnnotatedDocxImage({ image, compact, tool, penColor, highlightColor, annotations, onChange }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const node = host.current
    if (!node) return
    const update = () => {
      const img = node.querySelector('img')
      if (!img || img.clientWidth < 8 || img.clientHeight < 8) return
      setSize({ width: img.clientWidth, height: img.clientHeight })
    }
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [image.dataUrl])

  const ready = size.width >= 8 && size.height >= 8

  return <figure className={compact ? 'docx-submission-preview__cell-image' : undefined}>
    <div ref={host} className="docx-submission-preview__image-host">
      {ready
        ? <AnnotationCanvas tool={tool} annotations={annotations.filter(isImageAnnotation)} width={size.width} height={size.height} penColor={penColor} highlightColor={highlightColor} onChange={onChange} stageSelector=".docx-submission-preview__stage">
            <img src={image.dataUrl} alt={image.altText ?? 'Ảnh trong DOCX'} draggable={false} />
          </AnnotationCanvas>
        : <img src={image.dataUrl} alt={image.altText ?? 'Ảnh trong DOCX'} draggable={false} onLoad={event => setSize({ width: event.currentTarget.clientWidth, height: event.currentTarget.clientHeight })} />}
    </div>
    {compact ? null : <figcaption>Ảnh gốc · SHA-256 {image.sha256.slice(0, 12)}…</figcaption>}
  </figure>
}
