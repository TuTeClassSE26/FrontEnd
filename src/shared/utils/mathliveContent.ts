/** Convert between markdown (`$math$`) and MathLive mixed `\text{…}` + math. */

import { compactAssignmentMathDelimiters,looksLikeEscapedMathlive,repairAssignmentLatex } from '@/shared/components/question-content/mathpixMarkdown'

const MARKDOWN_IMAGE = /!\[([^\]]*)]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g
const MARKDOWN_DOCUMENT = /(?<!!)\[([^\]]*)]\(([^)\s]+\.(?:pdf|docx))(?:\s+["'][^"']*["'])?\)/gi
const HTML_TABLE = /<table\b[\s\S]*?<\/table>/gi

export type EditorMediaBlock =
  | { kind: 'image'; markdown: string; alt: string; src: string }
  | { kind: 'file'; markdown: string; title: string; src: string }
  | { kind: 'table'; markdown: string }

function extractBalancedEnvironment(source: string, env: string): { start: number; end: number } | null {
  const openRe = new RegExp(String.raw`\\begin\s*\{${env}\*?\}`, 'g')
  const closeRe = new RegExp(String.raw`\\end\s*\{${env}\*?\}`, 'g')
  const first = openRe.exec(source)
  if (!first) return null
  const start = first.index
  let depth = 1
  let index = first.index + first[0].length
  while (index < source.length && depth > 0) {
    openRe.lastIndex = index
    closeRe.lastIndex = index
    const nextOpen = openRe.exec(source)
    const nextClose = closeRe.exec(source)
    if (!nextClose) return null
    if (nextOpen && nextOpen.index < nextClose.index) {
      depth += 1
      index = nextOpen.index + nextOpen[0].length
    } else {
      depth -= 1
      index = nextClose.index + nextClose[0].length
    }
  }
  if (depth !== 0) return null
  return { start, end: index }
}

function tidyText(value: string) {
  return value.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

export function mediaPlaceholder(index: number) {
  return `<!--tute-media-${index}-->`
}

export type EditorMediaSegment =
  | { kind: 'text'; value: string }
  | { kind: 'media'; block: EditorMediaBlock }

function replaceWithPlaceholder(source: string, start: number, end: number, blocks: EditorMediaBlock[], block: EditorMediaBlock) {
  blocks.push(block)
  return `${source.slice(0, start)}\n${mediaPlaceholder(blocks.length - 1)}\n${source.slice(end)}`
}

export function extractEditorMedia(markdown: string): { text: string; blocks: EditorMediaBlock[] } {
  const blocks: EditorMediaBlock[] = []
  let text = repairAssignmentLatex(markdown).replace(MARKDOWN_IMAGE, (block, alt, src) => {
    if (isDocumentSrc(src)) {
      blocks.push({ kind: 'file', markdown: editorFileMarkdown(src, alt), title: attachmentTitle(alt, src), src })
    } else {
      blocks.push({ kind: 'image', markdown: block, alt, src })
    }
    return `\n${mediaPlaceholder(blocks.length - 1)}\n`
  })
  text = text.replace(MARKDOWN_DOCUMENT, (block, title, src) => {
    blocks.push({ kind: 'file', markdown: block, title: attachmentTitle(title, src), src })
    return `\n${mediaPlaceholder(blocks.length - 1)}\n`
  })
  text = text.replace(HTML_TABLE, (block) => {
    blocks.push({ kind: 'table', markdown: block })
    return `\n${mediaPlaceholder(blocks.length - 1)}\n`
  })
  for (const env of ['tabular', 'table']) {
    let found = extractBalancedEnvironment(text, env)
    while (found) {
      text = replaceWithPlaceholder(text, found.start, found.end, blocks, { kind: 'table', markdown: text.slice(found.start, found.end) })
      found = extractBalancedEnvironment(text, env)
    }
  }
  return { text: tidyText(text), blocks }
}

export function splitEditorSegments(markdown: string): EditorMediaSegment[] {
  const { text, blocks } = extractEditorMedia(markdown)
  if (!blocks.length) return text ? [{ kind: 'text', value: text }] : []
  return text.split(/(<!--tute-media-\d+-->)/).flatMap((part): EditorMediaSegment[] => {
    const match = part.match(/^<!--tute-media-(\d+)-->$/)
    if (match) {
      const block = blocks[Number(match[1])]
      return block ? [{ kind: 'media', block }] : []
    }
    const value = tidyText(part)
    return value ? [{ kind: 'text', value }] : []
  })
}

export function joinEditorSegments(segments: EditorMediaSegment[]): string {
  return tidyText(segments.map((segment) => (
    segment.kind === 'text' ? segment.value : segment.block.markdown
  )).filter(Boolean).join('\n\n'))
}

export function editorImageMarkdown(src: string, alt = '') {
  return `![${alt}](${src})`
}

export function editorFileMarkdown(src: string, title = '') {
  return `[${attachmentTitle(title, src)}](${src})`
}

export interface EditorFileAttachment {
  src: string
  title: string
}

export function extractFileAttachments(markdown: string): { body: string; files: EditorFileAttachment[] } {
  const segments = splitEditorSegments(markdown)
  const files = segments.flatMap((segment) => (
    segment.kind === 'media' && segment.block.kind === 'file'
      ? [{ src: segment.block.src, title: segment.block.title }]
      : []
  ))
  const body = joinEditorSegments(segments.filter((segment) => !(segment.kind === 'media' && segment.block.kind === 'file')))
  return { body, files }
}

export function appendFileAttachments(body: string, files: EditorFileAttachment[]) {
  return tidyText([
    body,
    ...files.map((file) => editorFileMarkdown(file.src, file.title)),
  ].filter(Boolean).join('\n\n'))
}

function isDocumentSrc(src: string) {
  return /\.(pdf|docx)(?:[?#].*)?$/i.test(src.split('/').at(-1) ?? src)
}

function attachmentTitle(title: string, src: string) {
  const fallback = (src.split('/').at(-1) ?? 'Tệp đính kèm').split(/[?#]/, 1)[0]
  return (title || fallback).replace(/[[\]]/g, '').trim() || 'Tệp đính kèm'
}

export function removeEditorSegmentAt(segments: EditorMediaSegment[], index: number): EditorMediaSegment[] {
  return segments.filter((_, segmentIndex) => segmentIndex !== index)
}

export function replaceEditorSegmentWithImage(
  segments: EditorMediaSegment[],
  index: number,
  src: string,
  alt = '',
): EditorMediaSegment[] {
  const markdown = editorImageMarkdown(src, alt)
  return segments.map((segment, segmentIndex) => (
    segmentIndex === index
      ? { kind: 'media', block: { kind: 'image', markdown, alt, src } }
      : segment
  ))
}

export function needsMathpixLayout(markdown: string) {
  return /\\begin\s*\{(?:tabular|table|tikzpicture|figure)\}|\\slashbox|!\[[^\]]*]\(|<table\b|<img\b/i.test(markdown)
}

export { looksLikeEscapedMathlive }

export function restoreImportedContent(current: string, original?: string | null) {
  let restored = current
  if (!current) restored = original ?? current
  else if (looksLikeEscapedMathlive(current)) {
    restored = original && !looksLikeEscapedMathlive(original) ? original : repairAssignmentLatex(current)
  } else if (original && current !== original) {
    // Only undo MathLive's damage (spaced dollars, layout lost with it). A table/image missing from clean text
    // is a deliberate deletion by the teacher (e.g. the school-name header of a scanned exam): never restore it.
    if (needsMathpixLayout(original) && /\$ [^$]+ \$/.test(current)) restored = original
  }
  return compactAssignmentMathDelimiters(restored ?? '')
}

export function restoreEditorMedia(text: string, blocks: EditorMediaBlock[]): string {
  if (!blocks.length) return text
  let next = text
  let replaced = false
  blocks.forEach((block, index) => {
    const token = mediaPlaceholder(index)
    if (!next.includes(token)) return
    next = next.replace(token, `\n\n${block.markdown}\n\n`)
    replaced = true
  })
  if (replaced) return tidyText(next)
  if (blocks.every((block) => text.includes(block.markdown) || ('src' in block && text.includes(block.src)))) return text
  return tidyText([text, ...blocks.map((block) => block.markdown)].filter(Boolean).join('\n\n'))
}

export function extractMarkdownImages(markdown: string): { text: string; images: Array<{ markdown: string; alt: string; src: string }> } {
  const { text, blocks } = extractEditorMedia(markdown)
  return { text, images: blocks.filter((block): block is Extract<EditorMediaBlock, { kind: 'image' }> => block.kind === 'image') }
}

export function restoreMarkdownImages(text: string, images: Array<{ markdown: string; alt: string; src: string }>): string {
  return restoreEditorMedia(text, images.map((image) => ({ kind: 'image', ...image })))
}

/** MathLive text-mode can take `$math$` directly; `\text{…}` is only for math-mode fields. */
export function valueForTextField(markdown: string): string {
  if (!markdown) return ''
  if (markdown.includes('$')) return markdown
  if (/\\text(?:rm|it|bf|sf|tt)?\s*\{/.test(markdown)) return mathliveToMarkdown(markdown)
  return markdown
}

export function fieldToMarkdown(latex: string): string {
  if (!latex.trim()) return ''
  if (looksLikeEscapedMathlive(latex)) return ''
  if (latex.includes('$') && !/\\text(?:rm|it|bf|sf|tt)?\s*\{/.test(latex)) return latex
  return mathliveToMarkdown(latex)
}

function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/[{}]/g, '\\$&')
}

function unescapeText(value: string): string {
  return value.replace(/\\([\\{}])/g, '$1')
}

function wrapText(text: string): string {
  if (!text) return ''
  return text.split('\n').map((line) => {
    if (line === '') return '\\\\'
    return `\\text{${escapeText(line)}}`
  }).join('\\\\')
}

function readBraceGroup(source: string, openIndex: number): { inner: string; end: number } | null {
  if (source[openIndex] !== '{') return null
  let depth = 0
  for (let index = openIndex; index < source.length; index += 1) {
    const character = source[index]
    if (character === '\\' && index + 1 < source.length) {
      index += 1
      continue
    }
    if (character === '{') depth += 1
    else if (character === '}') {
      depth -= 1
      if (depth === 0) return { inner: source.slice(openIndex + 1, index), end: index + 1 }
    }
  }
  return null
}

export function markdownToMathlive(markdown: string): string {
  if (!markdown) return ''
  const chunks: string[] = []
  const pattern = /\$\$([\s\S]*?)\$\$|\$([^$\n]+)\$/g
  let last = 0
  for (const match of markdown.matchAll(pattern)) {
    if (match.index > last) chunks.push(wrapText(markdown.slice(last, match.index)))
    chunks.push((match[1] ?? match[2]).trim())
    last = match.index + match[0].length
  }
  if (last < markdown.length) chunks.push(wrapText(markdown.slice(last)))
  if (!chunks.length) return wrapText(markdown)
  return chunks.join('')
}

export function mathliveToMarkdown(latex: string): string {
  if (!latex.trim()) return ''
  const parts: string[] = []
  let index = 0
  let math = ''

  const flushMath = () => {
    const compact = math.replace(/\s+/g, '')
    if (compact === '\\\\') {
      parts.push('\n')
      math = ''
      return
    }
    const value = math.trim()
    if (value) parts.push(`$${value}$`)
    math = ''
  }

  while (index < latex.length) {
    const textCommand = latex.slice(index).match(/^\\text(?:rm|it|bf|sf|tt)?\*?/)
    if (textCommand) {
      let cursor = index + textCommand[0].length
      while (latex[cursor] === ' ') cursor += 1
      if (latex[cursor] === '{') {
        const group = readBraceGroup(latex, cursor)
        if (group) {
          flushMath()
          parts.push(unescapeText(group.inner))
          index = group.end
          continue
        }
      }
    }
    math += latex[index]
    index += 1
  }
  flushMath()
  return parts.join('')
}
