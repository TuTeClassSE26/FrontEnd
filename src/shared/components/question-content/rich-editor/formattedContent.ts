import type { JSONContent } from '@tiptap/core'
import { tokenizeProse, wrapFormulaMarkdown } from './proseContent'

/**
 * Formatted text for editors with a formatting toolbar.
 *
 * Stored as markdown that `AssignmentRichContent` renders: formulas stay `$…$`, lists are
 * `- ` / `1. ` lines, and inline styles are HTML tags the renderer allows (`strong`, `em`,
 * `a`, and `span` with a style for underline, strike-through and highlight).
 */

export const HIGHLIGHT_COLOR = '#fef08a'

type MarkJson = { type: string; attrs?: Record<string, unknown> }

const UNDERLINE_STYLE = 'text-decoration: underline'
const STRIKE_STYLE = 'text-decoration: line-through'
const HIGHLIGHT_STYLE = `background-color: ${HIGHLIGHT_COLOR}`
const MATH_PLACEHOLDER = 'data-tc-math'
const KNOWN_TAG = /<\/?(?:strong|b|em|i|u|s|del|strike|mark|span|a|br)\b[^>]*>/i
const LIST_LINE = /^(\s*)([-*+]|(\d+)[.)])\s+(.*)$/

// ---------------------------------------------------------------- serialize

function escapeText(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/([\\*_~`])/g, '\\$1')
}

function escapeHtmlAttribute(value: string) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

/** Text at the start of a line must not turn into a heading or a list. */
function escapeLineStarts(value: string) {
  return value
    .split('\n')
    .map(line => line
      .replace(/^(\s*)#/, '$1\\#')
      .replace(/^(\s*)([-+])(\s)/, '$1\\$2$3')
      .replace(/^(\s*)(\d+)\.(\s)/, '$1$2\\.$3')
      // `\)` would read as the end of a `\(…\)` formula, so use the HTML entity.
      .replace(/^(\s*)(\d+)\)(\s)/, '$1$2&#41;$3'))
    .join('\n')
}

function wrapMarks(text: string, marks: MarkJson[] | undefined) {
  let html = text
  const has = (type: string) => marks?.find(mark => mark.type === type)
  if (has('highlight')) html = `<span style="${HIGHLIGHT_STYLE}">${html}</span>`
  if (has('strike')) html = `<span style="${STRIKE_STYLE}">${html}</span>`
  if (has('underline')) html = `<span style="${UNDERLINE_STYLE}">${html}</span>`
  if (has('italic')) html = `<em>${html}</em>`
  if (has('bold')) html = `<strong>${html}</strong>`
  const link = has('link')
  const href = typeof link?.attrs?.href === 'string' ? link.attrs.href : ''
  if (link && /^(https?:|mailto:)/i.test(href)) html = `<a href="${escapeHtmlAttribute(href)}">${html}</a>`
  return html
}

function serializeInline(nodes: JSONContent[] | undefined): string {
  const parts: string[] = []
  for (const node of nodes ?? []) {
    if (node.type === 'hardBreak') parts.push('\n')
    else if (node.type === 'formula') parts.push(wrapFormulaMarkdown(String(node.attrs?.latex ?? ''), Boolean(node.attrs?.display)))
    else if (node.type === 'text' && node.text) parts.push(wrapMarks(escapeText(node.text), node.marks as MarkJson[] | undefined))
  }
  return escapeLineStarts(parts.join(''))
}

function serializeList(node: JSONContent, depth: number): string[] {
  const ordered = node.type === 'orderedList'
  const start = Number(node.attrs?.start ?? 1) || 1
  const indent = '   '.repeat(depth)
  const lines: string[] = []
  ;(node.content ?? []).forEach((item, index) => {
    const marker = ordered ? `${start + index}.` : '-'
    let first = true
    for (const child of item.content ?? []) {
      if (child.type === 'bulletList' || child.type === 'orderedList') {
        lines.push(...serializeList(child, depth + 1))
        continue
      }
      // Inside a list item a hard break would end the item, so keep the text on one line.
      const text = serializeInline(child.content).replace(/\n/g, ' ')
      lines.push(first ? `${indent}${marker} ${text}` : `${indent}   ${text}`)
      first = false
    }
    if (first) lines.push(`${indent}${marker} `)
  })
  return lines
}

export function serializeFormattedDoc(doc: JSONContent | null | undefined): string {
  const blocks: string[] = []
  for (const node of doc?.content ?? []) {
    if (node.type === 'paragraph') blocks.push(serializeInline(node.content))
    else if (node.type === 'bulletList' || node.type === 'orderedList') blocks.push(serializeList(node, 0).join('\n'))
  }
  // Empty paragraphs only add spacing; drop them so blank lines do not pile up.
  return blocks.filter(block => block.trim().length > 0).join('\n\n').trim()
}

// -------------------------------------------------------------------- parse

function unescapeText(value: string) {
  return value.replace(/\\([\\*_~`#+\-.])/g, '$1')
}

function decodeEntities(value: string) {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#41;/g, ')')
    .replace(/&amp;/g, '&')
}

function marksOf(element: Element): MarkJson[] {
  const tag = element.tagName.toLowerCase()
  if (tag === 'strong' || tag === 'b') return [{ type: 'bold' }]
  if (tag === 'em' || tag === 'i') return [{ type: 'italic' }]
  if (tag === 'u') return [{ type: 'underline' }]
  if (tag === 's' || tag === 'del' || tag === 'strike') return [{ type: 'strike' }]
  if (tag === 'mark') return [{ type: 'highlight' }]
  if (tag === 'a') {
    const href = element.getAttribute('href') ?? ''
    return /^(https?:|mailto:)/i.test(href) ? [{ type: 'link', attrs: { href } }] : []
  }
  if (tag === 'span') {
    const style = (element.getAttribute('style') ?? '').toLowerCase()
    const marks: MarkJson[] = []
    if (style.includes('underline')) marks.push({ type: 'underline' })
    if (style.includes('line-through')) marks.push({ type: 'strike' })
    if (style.includes('background')) marks.push({ type: 'highlight' })
    return marks
  }
  return []
}

function pushText(out: JSONContent[], text: string, marks: MarkJson[]) {
  if (!text) return
  out.push(marks.length ? { type: 'text', text, marks } : { type: 'text', text })
}

function pushPlainLines(out: JSONContent[], text: string, marks: MarkJson[]) {
  text.split('\n').forEach((part, index) => {
    if (index > 0) out.push({ type: 'hardBreak' })
    pushText(out, unescapeText(part), marks)
  })
}

/** One paragraph (or list item) of stored text into Tiptap inline nodes. */
export function parseFormattedInline(source: string): JSONContent[] {
  const formulas: JSONContent[] = []
  let html = ''
  for (const token of tokenizeProse(source)) {
    if (token.kind === 'math') {
      html += `<span ${MATH_PLACEHOLDER}="${formulas.length}"></span>`
      formulas.push({ type: 'formula', attrs: { latex: token.latex, display: token.display } })
    } else {
      html += token.value
    }
  }

  const out: JSONContent[] = []
  if (!KNOWN_TAG.test(html) && formulas.length === 0) {
    pushPlainLines(out, decodeEntities(html), [])
    return out
  }

  // Plain text that only contains formulas is not HTML; escape it so "a<b" stays text.
  const markup = KNOWN_TAG.test(html.replace(/<span data-tc-math="\d+"><\/span>/g, ''))
    ? html
    : html.replace(/<(?!span data-tc-math|\/span>)/g, '&lt;')
  const body = new DOMParser().parseFromString(`<body>${markup}</body>`, 'text/html').body

  const walk = (node: Node, marks: MarkJson[]) => {
    if (node.nodeType === Node.TEXT_NODE) {
      pushPlainLines(out, node.textContent ?? '', marks)
      return
    }
    if (!(node instanceof Element)) return
    const mathIndex = node.getAttribute(MATH_PLACEHOLDER)
    if (mathIndex !== null) {
      const formula = formulas[Number(mathIndex)]
      if (formula) out.push(formula)
      return
    }
    if (node.tagName.toLowerCase() === 'br') {
      out.push({ type: 'hardBreak' })
      return
    }
    const next = [...marks]
    for (const mark of marksOf(node)) if (!next.some(item => item.type === mark.type)) next.push(mark)
    node.childNodes.forEach(child => walk(child, next))
  }
  body.childNodes.forEach(child => walk(child, []))
  return out
}

function paragraph(source: string): JSONContent {
  const content = parseFormattedInline(source)
  return content.length ? { type: 'paragraph', content } : { type: 'paragraph' }
}

interface ListFrame {
  indent: number
  list: JSONContent
}

function parseList(lines: string[]): JSONContent {
  const stack: ListFrame[] = []
  let root: JSONContent | null = null
  for (const line of lines) {
    const match = LIST_LINE.exec(line)
    if (!match) {
      // A continuation line belongs to the last item of the innermost list.
      const items = stack.at(-1)?.list.content
      items?.at(-1)?.content?.push(paragraph(line.trim()))
      continue
    }
    const indent = match[1].length
    const ordered = match[3] !== undefined
    const type = ordered ? 'orderedList' : 'bulletList'
    while (stack.length && stack[stack.length - 1].indent > indent) stack.pop()
    let frame = stack.at(-1)
    if (!frame || frame.indent < indent) {
      const list: JSONContent = { type, content: [] }
      if (ordered) list.attrs = { start: Number(match[3]) || 1 }
      if (frame) frame.list.content?.at(-1)?.content?.push(list)
      else root = list
      frame = { indent, list }
      stack.push(frame)
    }
    frame.list.content?.push({ type: 'listItem', content: [paragraph(match[4])] })
  }
  return root ?? { type: 'bulletList', content: [] }
}

export function formattedMarkdownToDoc(markdown: string): JSONContent {
  const source = (markdown ?? '').replace(/\r\n/g, '\n').trim()
  if (!source) return { type: 'doc', content: [{ type: 'paragraph' }] }
  const content: JSONContent[] = []
  for (const block of source.split(/\n{2,}/)) {
    const lines = block.split('\n')
    if (LIST_LINE.test(lines[0])) content.push(parseList(lines))
    else content.push(paragraph(block))
  }
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] }
}
