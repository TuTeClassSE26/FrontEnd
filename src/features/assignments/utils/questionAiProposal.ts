/** Strip A/B/C/D dumped into the stem after the model extracted real choices. */
export function stripTrailingMcqChoiceDump(content: string): string {
  const start = content.search(/\s+A(?:\s|[.$)\]])/i)
  if (start < 0) return content
  const tail = content.slice(start)
  if (!/\sB(?:\s|[.$)\]])/i.test(tail) || !/\sC(?:\s|[.$)\]])/i.test(tail)) return content
  return content.slice(0, start).trimEnd()
}

/** Mathpix/MathLive need `$...$`; models often emit bare `\frac` / `\cdot`. */
export function ensureChoiceMathMarkdown(content: string): string {
  const trimmed = content.trim()
  if (!trimmed) return trimmed
  if (/\$|\\begin\{|```/.test(trimmed)) return trimmed
  if (/\\[a-zA-Z]+|[_^{]/.test(trimmed)) return `$${trimmed}$`
  return trimmed
}
