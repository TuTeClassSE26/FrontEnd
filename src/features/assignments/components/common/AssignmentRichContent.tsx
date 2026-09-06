import ReactMarkdown from 'react-markdown'
import rehypeKatex from 'rehype-katex'
import remarkMath from 'remark-math'
import 'katex/dist/katex.min.css'
import './assignment-rich-content.css'

interface AssignmentRichContentProps {
  content: string
  imageKey?: string | null
  imageUrl?: string | null
  className?: string
}

function fileNameOf(value: string) {
  const withoutQuery = value.split(/[?#]/, 1)[0]
  return withoutQuery.split('/').at(-1) ?? withoutQuery
}

function isAbsoluteAsset(value: string) {
  return /^(?:https?:|data:|blob:)/i.test(value)
}

function resolveImageSource(source: string | undefined, imageKey?: string | null, imageUrl?: string | null) {
  if (!source) return imageUrl ?? ''
  if (isAbsoluteAsset(source)) return source
  if (imageUrl && (!imageKey || fileNameOf(source) === fileNameOf(imageKey))) return imageUrl
  return source
}

function containsMarkdownImage(content: string, imageKey?: string | null) {
  const sources = Array.from(content.matchAll(/!\[[^\]]*]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g), (match) => match[1])
  if (!imageKey) return sources.length > 0
  return sources.some((source) => fileNameOf(source) === fileNameOf(imageKey))
}

export function AssignmentRichContent({ content, imageKey, imageUrl, className }: AssignmentRichContentProps) {
  const showStandaloneImage = Boolean(imageUrl) && !containsMarkdownImage(content, imageKey)
  return (
    <div className={`assignment-rich-content${className ? ` ${className}` : ''}`}>
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[[rehypeKatex, { strict: 'ignore', throwOnError: false, errorColor: '#c2410c' }]]}
        components={{
          a: ({ children, ...props }) => <a {...props} target="_blank" rel="noreferrer">{children}</a>,
          img: ({ src, alt }) => {
            const resolvedSource = resolveImageSource(src, imageKey, imageUrl)
            return resolvedSource ? <img src={resolvedSource} alt={alt ?? 'Hình minh họa câu hỏi'} loading="lazy" /> : null
          },
        }}
      >
        {content}
      </ReactMarkdown>
      {showStandaloneImage && <img src={imageUrl!} alt="Hình minh họa câu hỏi" loading="lazy" />}
    </div>
  )
}
