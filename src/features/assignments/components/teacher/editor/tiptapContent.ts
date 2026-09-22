import type { JSONContent } from '@tiptap/core'
import { compactAssignmentMathDelimiters, prepareAssignmentMarkdown } from '@/shared/components/question-content/mathpixMarkdown'
import {
  editorImageMarkdown,
  splitEditorSegments,
} from './mathliveContent'
import { tokenizeProse, wrapFormulaMarkdown } from './proseContent'

function tidy(value: string) {
  return value.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

function inlineFromMarkdown(markdown: string): JSONContent[] {
  return tokenizeProse(markdown).flatMap((token): JSONContent[] => {
    if (token.kind === 'math') {
      return [{ type: 'formula', attrs: { latex: token.latex, display: token.display } }]
    }
    if (!token.value) return []
    return [{ type: 'text', text: token.value }]
  })
}

function paragraphsFromText(markdown: string): JSONContent[] {
  const source = markdown.replace(/\r\n/g, '\n')
  if (!source.trim()) return [{ type: 'paragraph' }]
  return source.split(/\n{2,}/).map((block) => {
    const lines = block.split('\n')
    const content: JSONContent[] = []
    lines.forEach((line, index) => {
      content.push(...inlineFromMarkdown(line))
      if (index < lines.length - 1) content.push({ type: 'hardBreak' })
    })
    return { type: 'paragraph', content: content.length ? content : undefined }
  })
}

export function markdownToTiptapDoc(markdown: string): JSONContent {
  const prepared = prepareAssignmentMarkdown(markdown ?? '')
  const segments = splitEditorSegments(prepared)
  const content: JSONContent[] = []
  for (const segment of segments) {
    if (segment.kind === 'text') {
      content.push(...paragraphsFromText(segment.value))
      continue
    }
    if (segment.block.kind === 'image') {
      content.push({ type: 'image', attrs: { src: segment.block.src, alt: segment.block.alt } })
      continue
    }
    if (segment.block.kind === 'file') continue
    content.push({ type: 'mathpixBlock', attrs: { markdown: segment.block.markdown } })
  }
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] }
}

function serializeInline(nodes: JSONContent[] | undefined): string {
  return (nodes ?? []).map((node) => {
    if (node.type === 'hardBreak') return '\n'
    if (node.type === 'formula') {
      return wrapFormulaMarkdown(String(node.attrs?.latex ?? ''), Boolean(node.attrs?.display))
    }
    if (node.type === 'text') return node.text ?? ''
    if (node.content) return serializeInline(node.content)
    return ''
  }).join('')
}

export function serializeTiptapDoc(doc: JSONContent | null | undefined): string {
  const parts: string[] = []
  for (const node of doc?.content ?? []) {
    if (node.type === 'paragraph') {
      parts.push(serializeInline(node.content))
      continue
    }
    if (node.type === 'image') {
      parts.push(editorImageMarkdown(String(node.attrs?.src ?? ''), String(node.attrs?.alt ?? '')))
      continue
    }
    if (node.type === 'mathpixBlock') {
      parts.push(String(node.attrs?.markdown ?? ''))
    }
  }
  return compactAssignmentMathDelimiters(tidy(parts.filter((part) => part.length > 0).join('\n\n')))
}
