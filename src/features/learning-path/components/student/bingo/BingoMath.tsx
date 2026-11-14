import katex from 'katex'
import 'katex/dist/katex.min.css'

function renderLatex(latex: string, displayMode: boolean): string {
  return katex.renderToString(latex, { displayMode, throwOnError: false, strict: false })
}

interface BingoMathProps {
  latex: string
  display?: boolean
  className?: string
}

/** Renders a single LaTeX expression (KaTeX output is generated from trusted static data). */
export function BingoMath({ latex, display = false, className }: BingoMathProps) {
  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: renderLatex(latex, display) }}
    />
  )
}

interface BingoRichTextProps {
  text: string
  className?: string
}

/** Text with inline math segments wrapped in `$...$`. */
export function BingoRichText({ text, className }: BingoRichTextProps) {
  const parts = text.split(/(\$[^$]+\$)/g).filter(Boolean)
  return (
    <span className={className}>
      {parts.map((part, index) =>
        part.startsWith('$') && part.endsWith('$') ? (
          <BingoMath key={index} latex={part.slice(1, -1)} />
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </span>
  )
}

