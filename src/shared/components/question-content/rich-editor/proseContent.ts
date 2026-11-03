import { compactAssignmentMathDelimiters } from '@/shared/components/question-content/mathpixMarkdown'
import katex from 'katex'
import 'katex/contrib/mhchem'

const FORMULA_CLASS = 'assignment-prose-formula'
const MATH_TOKEN = /\$\$([\s\S]*?)\$\$|\$([^$\n]+)\$|\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)|\\begin\{(equation\*?|align\*?|aligned|gather\*?|gathered|cases)\}[\s\S]*?\\end\{\5\}/g
const BROKEN_LATEX_TAIL: Record<string, string> = {
  ightarrow: '\\rightarrow',
  ight: '\\right',
  abla: '\\nabla',
  eq: '\\neq',
  ho: '\\rho',
}

export type ProseToken =
  | { kind: 'text'; value: string }
  | { kind: 'math'; latex: string; display: boolean }

function restoreBrokenLatexCommands(markdown: string) {
  return markdown.replace(
    /(^|\n)(ightarrow|ight|abla|eq|ho)(?=$|[^A-Za-zÀ-ỹ])/g,
    (match, _lead: string, tail: string, offset: number, source: string) => {
      if (tail === 'ho') {
        const rest = source.slice(offset + match.length).trimStart()
        if (!rest || /^[A-Za-zÀ-ỹ]/.test(rest)) return match
      }
      return BROKEN_LATEX_TAIL[tail]
    },
  )
}

export function tokenizeProse(markdown: string): ProseToken[] {
  const source = compactAssignmentMathDelimiters(restoreBrokenLatexCommands(markdown ?? '').replace(/```(?:latex|math|tex)\s*\n([\s\S]*?)\n```/gi, (_, body: string) => {
    const math = body.trim()
    return math.startsWith('$') || math.startsWith('\\[') || math.startsWith('\\(') ? math : `$$${math}$$`
  }))
  if (!source) return []
  const tokens: ProseToken[] = []
  let last = 0
  for (const match of source.matchAll(MATH_TOKEN)) {
    if (match.index > last) tokens.push({ kind: 'text', value: source.slice(last, match.index) })
    tokens.push({ kind: 'math', latex: (match[1] ?? match[2] ?? match[3] ?? match[4] ?? match[0]).trim(), display: match[1] !== undefined || match[3] !== undefined || match[5] !== undefined })
    last = match.index + match[0].length
  }
  if (last < source.length) tokens.push({ kind: 'text', value: source.slice(last) })
  return tokens
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function normalizeFormulaLatex(latex: string) {
  return latex.trim().replace(/^\$+|\$+$/g, '').trim()
}

export function wrapFormulaMarkdown(latex: string, display = false) {
  const value = normalizeFormulaLatex(latex)
  if (!value) return ''
  return display ? `$$${value}$$` : `$${value}$`
}

export function renderFormulaHtml(latex: string, display = false) {
  try {
    return katex.renderToString(latex, {
      throwOnError: false,
      displayMode: display,
      output: 'html',
      strict: false,
    })
  } catch {
    return escapeHtml(latex)
  }
}

export function formulaMarkup(latex: string, display = false) {
  const value = normalizeFormulaLatex(latex)
  if (!value) return ''
  return `<span class="${FORMULA_CLASS}${display ? ' is-display' : ''}" contenteditable="false" data-latex="${escapeHtml(value)}" data-display="${display ? '1' : '0'}" role="button" aria-label="Sửa công thức">${renderFormulaHtml(value, display)}</span>`
}

export function markdownToProseHtml(markdown: string) {
  const html = tokenizeProse(markdown).map((token) => {
    if (token.kind === 'math') return formulaMarkup(token.latex, token.display)
    return escapeHtml(token.value).replace(/\n/g, '<br>')
  }).join('')
  return html || '<br>'
}

export function createFormulaElement(latex: string, display = false) {
  const template = document.createElement('template')
  template.innerHTML = formulaMarkup(latex, display)
  return template.content.firstElementChild as HTMLSpanElement
}

function isFormulaElement(node: Node) {
  return node instanceof HTMLElement && node.dataset.latex != null && node.classList.contains(FORMULA_CLASS)
}

function serializeNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? ''
  if (!(node instanceof HTMLElement)) return ''
  if (isFormulaElement(node)) {
    return wrapFormulaMarkdown(node.dataset.latex ?? '', node.dataset.display === '1')
  }
  if (node.tagName === 'BR') return '\n'
  const inner = Array.from(node.childNodes).map(serializeNode).join('')
  if (node.tagName === 'DIV' || node.tagName === 'P') return `${inner}\n`
  return inner
}

export function serializeProse(host: HTMLElement) {
  return compactAssignmentMathDelimiters(
    Array.from(host.childNodes).map(serializeNode).join('')
      .replace(/\u00A0/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
  )
}

const caretByHost = new WeakMap<HTMLElement, Range>()

export function rememberProseCaret(host: HTMLElement) {
  const selection = window.getSelection()
  if (!selection?.rangeCount) return
  const node = selection.anchorNode
  if (!node || !host.contains(node)) return
  caretByHost.set(host, selection.getRangeAt(0).cloneRange())
}

function rangeInside(host: HTMLElement) {
  const saved = caretByHost.get(host)
  if (saved && host.contains(saved.startContainer)) return saved
  const selection = window.getSelection()
  if (selection?.rangeCount && selection.anchorNode && host.contains(selection.anchorNode)) {
    return selection.getRangeAt(0)
  }
  return null
}

export function insertFormulaInto(host: HTMLElement, latex: string, display = false) {
  const value = normalizeFormulaLatex(latex)
  if (!value) return
  const formula = createFormulaElement(value, display)
  const space = document.createTextNode(' ')
  const range = rangeInside(host)
  if (range) {
    range.deleteContents()
    range.insertNode(space)
    range.insertNode(formula)
    range.setStartAfter(space)
    range.collapse(true)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    caretByHost.set(host, range.cloneRange())
  } else {
    host.append(formula, space)
  }
  host.dispatchEvent(new Event('input', { bubbles: true }))
}

export function replaceFormulaElement(formula: HTMLElement, latex: string) {
  const value = normalizeFormulaLatex(latex)
  const display = formula.dataset.display === '1'
  if (!value) {
    formula.remove()
    return
  }
  formula.dataset.latex = value
  formula.classList.toggle('is-display', display)
  formula.innerHTML = renderFormulaHtml(value, display)
}

export function formulaFromEventTarget(target: EventTarget | null, host: HTMLElement) {
  if (!(target instanceof Element)) return null
  const formula = target.closest(`.${FORMULA_CLASS}`)
  return formula instanceof HTMLElement && host.contains(formula) ? formula : null
}

export function insertProseLineBreak() {
  if (typeof document.execCommand === 'function' && document.execCommand('insertLineBreak')) return
  const selection = window.getSelection()
  if (!selection?.rangeCount) return
  const range = selection.getRangeAt(0)
  range.deleteContents()
  const lineBreak = document.createElement('br')
  range.insertNode(lineBreak)
  range.setStartAfter(lineBreak)
  range.collapse(true)
  selection.removeAllRanges()
  selection.addRange(range)
}

export function insertMarkdownInto(host: HTMLElement, markdown: string) {
  const html = markdownToProseHtml(markdown)
  if (typeof document.execCommand === 'function' && document.queryCommandSupported?.('insertHTML') && document.execCommand('insertHTML', false, html === '<br>' ? markdown : html)) {
    host.dispatchEvent(new Event('input', { bubbles: true }))
    return
  }
  const template = document.createElement('template')
  template.innerHTML = html === '<br>' ? escapeHtml(markdown) : html
  const range = rangeInside(host)
  if (!range) {
    host.append(template.content)
    host.dispatchEvent(new Event('input', { bubbles: true }))
    return
  }
  range.deleteContents()
  const fragment = template.content
  const last = fragment.lastChild
  range.insertNode(fragment)
  if (last) {
    range.setStartAfter(last)
    range.collapse(true)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    caretByHost.set(host, range.cloneRange())
  }
  host.dispatchEvent(new Event('input', { bubbles: true }))
}
