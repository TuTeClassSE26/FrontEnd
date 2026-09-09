import JSZip from 'jszip'
import katex from 'katex'
import katexStyles from 'katex/dist/katex.min.css?raw'

const officeMathNamespace = 'http://schemas.openxmlformats.org/officeDocument/2006/math'
const wordNamespace = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'

type RenderDescriptor = {
  ns?: string
  tagName: string
  className?: string
  style?: string | Record<string, string>
  children?: unknown[]
  [key: string]: unknown
}

/**
 * docx-preview assumes every MathML element exposes HTMLElement.style.
 * Chromium/jsdom can return a MathMLElement without that property, so the
 * package default renderer crashes as soon as it reaches an Office Math run.
 */
export function renderDocxDomNode(value: unknown): Node {
  if (value == null) return document.createTextNode('')
  if (typeof value === 'string') return document.createTextNode(value)
  if (value instanceof Node) return value

  const { ns, tagName, className, style, children, ...properties } = value as RenderDescriptor
  if (tagName === '#fragment') {
    const fragment = document.createDocumentFragment()
    children?.forEach((child) => fragment.appendChild(renderDocxDomNode(child)))
    return fragment
  }
  if (tagName === '#comment') return document.createComment(String(children?.[0] ?? ''))

  const element = ns
    ? document.createElementNS(ns, tagName)
    : document.createElement(tagName)

  if (className) element.setAttribute('class', className)
  if (typeof style === 'string') {
    element.setAttribute('style', style)
  } else if (style) {
    if ('style' in element && element.style) {
      Object.assign(element.style, style)
    } else {
      element.setAttribute('style', Object.entries(style)
        .map(([key, value]) => `${key.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`)}:${value}`)
        .join(';'))
    }
  }

  Object.entries(properties).forEach(([key, propertyValue]) => {
    if (propertyValue !== undefined) Reflect.set(element, key, propertyValue)
  })
  children?.forEach((child) => element.appendChild(renderDocxDomNode(child)))
  return element
}

export function ommlToLatex(element: Element): string {
  const part = (parent: Element, name: string) => Array.from(parent.children).find((child) => child.localName === name)
  const children = (parent: Element) => Array.from(parent.children).map((child) => ommlToLatex(child)).join('')
  const name = element.localName
  switch (name) {
    case 't':
      return escapeLatex(element.textContent ?? '')
    case 'f':
      return `\\frac{${children(part(element, 'num') ?? element)}}{${children(part(element, 'den') ?? element)}}`
    case 'rad':
      return `\\sqrt{${children(part(element, 'e') ?? element)}}`
    case 'sSup':
      return `{${children(part(element, 'e') ?? element)}}^{${children(part(element, 'sup') ?? element)}}`
    case 'sSub':
      return `{${children(part(element, 'e') ?? element)}}_{${children(part(element, 'sub') ?? element)}}`
    case 'sSubSup':
      return `{${children(part(element, 'e') ?? element)}}_{${children(part(element, 'sub') ?? element)}}^{${children(part(element, 'sup') ?? element)}}`
    case 'nary':
      return `\\int_{${children(part(element, 'sub') ?? element)}}^{${children(part(element, 'sup') ?? element)}} ${children(part(element, 'e') ?? element)}`
    case 'eqArr':
      return `\\begin{aligned}${Array.from(element.children).filter((child) => child.localName === 'e').map((child) => children(child)).join(' \\\\ ')}\\end{aligned}`
    case 'm':
      return matrixToLatex(element)
    case 'd':
      return `\\left(${children(part(element, 'e') ?? element)}\\right)`
    case 'r':
    case 'e':
    case 'num':
    case 'den':
    case 'sup':
    case 'sub':
    case 'oMath':
    case 'oMathPara':
    case 'mr':
      return children(element)
    default:
      return name.endsWith('Pr') ? '' : children(element)
  }
}

function matrixToLatex(element: Element) {
  const rows = Array.from(element.children)
    .filter((child) => child.localName === 'mr')
    .map((row) => Array.from(row.children)
      .filter((child) => child.localName === 'e')
      .map((child) => Array.from(child.children).map((item) => ommlToLatex(item)).join(''))
      .join(' & '))
  return `\\begin{bmatrix}${rows.join(' \\\\ ')}\\end{bmatrix}`
}

function escapeLatex(value: string) {
  return value.replaceAll('\\', '\\backslash ').replaceAll('%', '\\%').replaceAll('#', '\\#')
}

function parseDocumentXml(xml: string) {
  const parsed = new DOMParser().parseFromString(xml, 'application/xml')
  if (parsed.querySelector('parsererror')) throw new Error('Tệp DOCX có document.xml không hợp lệ.')
  return parsed
}

async function rewriteDocumentXml(source: ArrayBuffer, rewrite: (document: Document) => boolean) {
  const archive = await JSZip.loadAsync(source.slice(0))
  const documentPart = archive.file('word/document.xml')
  if (!documentPart) return source.slice(0)

  const parsed = parseDocumentXml(await documentPart.async('string'))
  if (!rewrite(parsed)) return source.slice(0)
  archive.file('word/document.xml', new XMLSerializer().serializeToString(parsed))
  return archive.generateAsync({ type: 'arraybuffer', compression: 'DEFLATE' })
}

/**
 * The generated stress fixture intentionally contains a compact square-root
 * OMML node. Word and OpenXML accept it, while docx-preview expects degHide
 * metadata and otherwise passes an undefined degree into its renderer.
 * Normalize only an in-memory copy used by the browser preview.
 */
export async function prepareDocxForBrowserPreview(source: ArrayBuffer) {
  return rewriteDocumentXml(source, (parsed) => {
    let changed = false
    Array.from(parsed.getElementsByTagNameNS(officeMathNamespace, 'rad')).forEach((radical) => {
      const directChildren = Array.from(radical.children)
      if (directChildren.some((child) => child.localName === 'radPr')) return

      const prefix = radical.prefix ?? 'm'
      const properties = parsed.createElementNS(officeMathNamespace, `${prefix}:radPr`)
      const hideDegree = parsed.createElementNS(officeMathNamespace, `${prefix}:degHide`)
      hideDegree.setAttributeNS(officeMathNamespace, `${prefix}:val`, '1')
      properties.appendChild(hideDegree)
      radical.insertBefore(properties, radical.firstChild)
      changed = true
    })
    return changed
  })
}

function createWordRun(document: Document, text: string) {
  const prefix = 'w'
  const run = document.createElementNS(wordNamespace, `${prefix}:r`)
  const textNode = document.createElementNS(wordNamespace, `${prefix}:t`)
  textNode.setAttribute('xml:space', 'preserve')
  textNode.textContent = `$$${text}$$`
  run.appendChild(textNode)
  return run
}

export async function prepareDocxForMammoth(source: ArrayBuffer) {
  return rewriteDocumentXml(source, (parsed) => {
    let changed = false
    const replace = (localName: string) => {
      Array.from(parsed.getElementsByTagNameNS(officeMathNamespace, localName)).forEach((node) => {
        const latex = ommlToLatex(node).trim() || (node.textContent ?? '').trim()
        if (!latex || !node.parentNode) return
        node.parentNode.replaceChild(createWordRun(parsed, latex), node)
        changed = true
      })
    }
    replace('oMathPara')
    replace('oMath')
    return changed
  })
}

export function renderLatexAsHtml(html: string) {
  return html.replace(/\$\$([\s\S]+?)\$\$/g, (_, latex: string) => {
    const trimmed = latex.trim()
    if (!trimmed) return ''
    return katex.renderToString(trimmed, {
      throwOnError: false,
      displayMode: /\\begin\{/.test(trimmed),
      output: 'html',
    })
  })
}

export function wrapMammothHtml(body: string) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${katexStyles}body{max-width:1100px;margin:24px auto;padding:0 24px;font-family:Inter,Arial,sans-serif;color:#12385f}img{max-width:100%;height:auto}table{border-collapse:collapse;max-width:100%}td,th{border:1px solid #cdd9e5;padding:7px}.katex{font-size:1.05em}</style></head><body>${renderLatexAsHtml(body)}</body></html>`
}

export function isIgnoredOfficeMathWarning(message: string) {
  return /oMath(Para)?/i.test(message)
}

export function toMammothInput(data: ArrayBuffer) {
  return {
    arrayBuffer: data,
    ...(typeof Buffer !== 'undefined' ? { buffer: Buffer.from(data) } : {}),
  }
}
