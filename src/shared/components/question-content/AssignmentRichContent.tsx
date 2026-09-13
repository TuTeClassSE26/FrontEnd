import { useEffect, useState } from 'react'
import {
  containsMarkdownImage,
  escapeAssignmentHtml,
  loadMathpixMarkdown,
  renderAssignmentHtml,
} from './mathpixMarkdown'
import './assignment-rich-content.css'

interface AssignmentRichContentProps {
  content: string
  imageKey?: string | null
  imageUrl?: string | null
  className?: string
}

export function AssignmentRichContent({ content, imageKey, imageUrl, className }: AssignmentRichContentProps) {
  const [html, setHtml] = useState(() => renderAssignmentHtml(content, imageKey, imageUrl) ?? escapeAssignmentHtml(content || ''))
  const showStandaloneImage = Boolean(imageUrl) && !containsMarkdownImage(content, imageKey)

  useEffect(() => {
    const ready = renderAssignmentHtml(content, imageKey, imageUrl)
    if (ready !== null) {
      setHtml(ready)
      return
    }
    let cancelled = false
    loadMathpixMarkdown()
      .then(() => {
        if (!cancelled) setHtml(renderAssignmentHtml(content, imageKey, imageUrl) ?? escapeAssignmentHtml(content || ''))
      })
      .catch((error) => {
        console.error('Failed to load mathpix-markdown-it', error)
        if (!cancelled) setHtml(escapeAssignmentHtml(content || ''))
      })
    return () => {
      cancelled = true
    }
  }, [content, imageKey, imageUrl])

  return (
    <div className={`assignment-rich-content${className ? ` ${className}` : ''}`}>
      <div className="assignment-rich-content__mmd" dangerouslySetInnerHTML={{ __html: html }} />
      {showStandaloneImage && <img src={imageUrl!} alt="Hình minh họa câu hỏi" loading="lazy" />}
    </div>
  )
}
