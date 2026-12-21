import { useContext, useEffect, useState } from 'react'
import {
  containsMarkdownImage,
  escapeAssignmentHtml,
  loadMathpixMarkdown,
  renderAssignmentHtml,
} from './mathpixMarkdown'
import { AssignmentDocumentPreviewContext, interceptAssignmentDocumentClick } from './assignmentDocumentPreview'
import './assignment-rich-content.css'
import { createLogger } from '@/services/logger'

const logger = createLogger('AssignmentRichContent')

interface AssignmentRichContentProps {
  content: string
  imageKey?: string | null
  imageUrl?: string | null
  figureUrls?: Record<string, string> | null
  figurePreviewUrls?: Record<string, string> | null
  className?: string
}

export function AssignmentRichContent({ content, imageKey, imageUrl, figureUrls, figurePreviewUrls, className }: AssignmentRichContentProps) {
  const [html, setHtml] = useState(() => renderAssignmentHtml(content, imageKey, imageUrl, figureUrls) ?? escapeAssignmentHtml(content || ''))
  const showStandaloneImage = Boolean(imageUrl) && !containsMarkdownImage(content, imageKey)
  const onOpenDocument = useContext(AssignmentDocumentPreviewContext)

  useEffect(() => {
    const ready = renderAssignmentHtml(content, imageKey, imageUrl, figureUrls)
    if (ready !== null) {
      setHtml(ready)
      return
    }
    let cancelled = false
    loadMathpixMarkdown()
      .then(() => {
        if (!cancelled) setHtml(renderAssignmentHtml(content, imageKey, imageUrl, figureUrls) ?? escapeAssignmentHtml(content || ''))
      })
      .catch((error) => {
        logger.error('mathpix_load_failed', { error })
        if (!cancelled) setHtml(escapeAssignmentHtml(content || ''))
      })
    return () => {
      cancelled = true
    }
  }, [content, imageKey, imageUrl, figureUrls])

  return (
    <div
      className={`assignment-rich-content${className ? ` ${className}` : ''}`}
      onClickCapture={(event) => interceptAssignmentDocumentClick(event, onOpenDocument, figureUrls, figurePreviewUrls)}
    >
      <div className="assignment-rich-content__mmd" dangerouslySetInnerHTML={{ __html: html }} />
      {showStandaloneImage && <img src={imageUrl!} alt="Hình minh họa câu hỏi" loading="lazy" />}
    </div>
  )
}
