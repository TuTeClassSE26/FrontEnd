import { createLogger } from '@/services/logger'

const logger = createLogger('MathpixMarkdown')
const MATHPIX_STYLE_ID = 'Mathpix-styles'
const MATHPIX_BUNDLE_ATTR = 'data-mathpix-bundle'

const SVG_ATTRS = [
  'viewBox', 'xmlns', 'width', 'height', 'fill', 'stroke', 'stroke-width', 'd',
  'transform', 'cx', 'cy', 'r', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'points',
  'opacity', 'preserveAspectRatio', 'class', 'style', 'id', 'display',
]

const HTML_SANITIZE = {
  disallowedTagsMode: 'discard',
  allowedTags: [
    'a', 'abbr', 'b', 'blockquote', 'br', 'caption', 'code', 'div', 'em',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img', 'li', 'ol', 'p', 'pre',
    'span', 'strong', 'sub', 'sup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'ul',
    'svg', 'path', 'g', 'defs', 'lineargradient', 'stop', 'circle', 'ellipse', 'line',
    'polygon', 'polyline', 'rect', 'text', 'tspan', 'figure', 'figcaption',
    'mjx-container', 'smiles',
  ],
  allowedAttributes: {
    '*': ['class', 'id', 'style', 'title', 'dir', 'lang'],
    a: ['href', 'name', 'target', 'rel', 'data-assignment-file'],
    img: ['src', 'alt', 'width', 'height'],
    table: ['width', 'border', 'cellpadding', 'cellspacing'],
    td: ['colspan', 'rowspan', 'align', 'valign', 'width'],
    th: ['colspan', 'rowspan', 'align', 'valign', 'width'],
    svg: SVG_ATTRS,
    path: SVG_ATTRS,
    g: SVG_ATTRS,
    circle: SVG_ATTRS,
    ellipse: SVG_ATTRS,
    line: SVG_ATTRS,
    polygon: SVG_ATTRS,
    polyline: SVG_ATTRS,
    rect: SVG_ATTRS,
    text: SVG_ATTRS,
    tspan: SVG_ATTRS,
    'mjx-container': ['jax', 'class', 'style'],
  },
  allowedSchemes: ['http', 'https', 'data', 'blob'],
}

type MathpixMarkdownModelApi = {
  getMathpixFontsStyle?: () => string
  getMathpixStyle?: (stylePreview?: boolean) => string
  loadMathJax?: (notScrolling?: boolean) => boolean
  markdownToHTML: (markdown: string, options?: Record<string, unknown>) => string
}

type MathpixWindow = Window & {
  MathpixMarkdownModel?: MathpixMarkdownModelApi
  markdownToHTML?: MathpixMarkdownModelApi['markdownToHTML']
  loadMathJax?: (notScrolling?: boolean) => boolean
}

let cachedModel: MathpixMarkdownModelApi | null = null
let loadPromise: Promise<MathpixMarkdownModelApi> | null = null

export function getCachedMathpixMarkdown() {
  return cachedModel
}

export function escapeAssignmentHtml(content: string) {
  return content
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')
}

function mathpixWindow() {
  return window as MathpixWindow
}

function modelFromWindow(): MathpixMarkdownModelApi | null {
  const host = mathpixWindow()
  if (host.MathpixMarkdownModel?.markdownToHTML) return host.MathpixMarkdownModel
  if (typeof host.markdownToHTML === 'function') {
    return {
      markdownToHTML: (markdown, options) => host.markdownToHTML!(markdown, options),
      loadMathJax: host.loadMathJax,
    }
  }
  return null
}

function modelFromModule(mod: { MathpixMarkdownModel?: MathpixMarkdownModelApi; default?: { MathpixMarkdownModel?: MathpixMarkdownModelApi } }) {
  return mod.MathpixMarkdownModel ?? mod.default?.MathpixMarkdownModel ?? null
}

function activateModel(model: MathpixMarkdownModelApi) {
  if (typeof window !== 'undefined' && import.meta.env.MODE !== 'test') {
    model.loadMathJax?.(true)
  }
  if (!document.getElementById(MATHPIX_STYLE_ID) && model.getMathpixStyle) {
    const style = document.createElement('style')
    style.id = MATHPIX_STYLE_ID
    style.textContent = (model.getMathpixFontsStyle?.() ?? '') + model.getMathpixStyle(false)
    document.head.appendChild(style)
  }
  cachedModel = model
  return model
}

function loadBrowserBundle() {
  const existing = modelFromWindow()
  if (existing) return Promise.resolve(activateModel(existing))

  return import('mathpix-markdown-it/es5/bundle.js?url').then(({ default: bundleUrl }) => new Promise<MathpixMarkdownModelApi>((resolve, reject) => {
    const finish = () => {
      mathpixWindow().loadMathJax?.(true)
      const model = modelFromWindow()
      if (!model) {
        reject(new Error('mathpix bundle loaded without markdownToHTML'))
        return
      }
      resolve(activateModel(model))
    }

    const existingScript = document.querySelector(`script[${MATHPIX_BUNDLE_ATTR}]`)
    if (existingScript) {
      if (modelFromWindow()) {
        finish()
        return
      }
      existingScript.addEventListener('load', finish, { once: true })
      existingScript.addEventListener('error', () => reject(new Error('mathpix bundle failed')), { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = bundleUrl
    script.async = true
    script.setAttribute(MATHPIX_BUNDLE_ATTR, 'true')
    script.onload = finish
    script.onerror = () => reject(new Error('mathpix bundle failed'))
    document.head.appendChild(script)
  }))
}

export function loadMathpixMarkdown(): Promise<MathpixMarkdownModelApi> {
  if (!loadPromise) {
    loadPromise = (import.meta.env.MODE === 'test'
      ? import('mathpix-markdown-it').then((mod) => {
          const model = modelFromModule(mod)
          if (!model?.markdownToHTML) throw new Error('MathpixMarkdownModel missing')
          return activateModel(model)
        })
      : loadBrowserBundle()
    ).catch((error) => {
      loadPromise = null
      throw error
    })
  }
  return loadPromise
}

export function fileNameOf(value: string) {
  const withoutQuery = value.split(/[?#]/, 1)[0]
  return withoutQuery.split('/').at(-1) ?? withoutQuery
}

export function isDocumentAttachment(source: string | undefined) {
  return /\.(pdf|docx)$/i.test(fileNameOf(source ?? ''))
}

function isAbsoluteAsset(value: string) {
  return /^(?:https?:|data:|blob:)/i.test(value)
}

export function lookupFigureUrl(
  source: string | undefined,
  figureUrls?: Record<string, string> | null,
) {
  if (!source || !figureUrls) return undefined
  const name = fileNameOf(source)
  if (!name) return undefined
  const decoded = safeDecode(name)
  return figureUrls[name]
    ?? figureUrls[decoded]
    ?? Object.entries(figureUrls).find(([key]) => {
      const keyName = fileNameOf(key)
      return keyName.toLowerCase() === name.toLowerCase() || keyName.toLowerCase() === decoded.toLowerCase()
    })?.[1]
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export function resolveImageSource(
  source: string | undefined,
  imageKey?: string | null,
  imageUrl?: string | null,
  figureUrls?: Record<string, string> | null,
) {
  if (!source) return imageUrl ?? ''
  const mapped = lookupFigureUrl(source, figureUrls)
  if (mapped) return mapped
  // Teacher-reference markers identify private attachments, not public asset URLs.
  if (/^teacher-reference-(?:local-)?[0-9a-f-]{36}\.[a-z0-9]+$/i.test(fileNameOf(source))) return ''
  if (isAbsoluteAsset(source) && !isSameOriginAppUrl(source)) return source
  const name = fileNameOf(source)
  if (imageUrl && (!imageKey || name === fileNameOf(imageKey))) return imageUrl
  return source
}

function isSameOriginAppUrl(value: string) {
  try {
    const url = new URL(value, typeof window !== 'undefined' ? window.location.href : 'http://localhost')
    return typeof window !== 'undefined'
      && url.origin === window.location.origin
      && /\/(student|teacher|login)\b/i.test(url.pathname)
  } catch {
    return false
  }
}

export function containsMarkdownImage(content: string, imageKey?: string | null) {
  const sources = Array.from(content.matchAll(/!\[[^\]]*]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g), (match) => match[1])
  if (!imageKey) return sources.length > 0
  return sources.some((source) => fileNameOf(source) === fileNameOf(imageKey))
}

export function rewriteMarkdownImageSources(
  content: string,
  imageKey?: string | null,
  imageUrl?: string | null,
  figureUrls?: Record<string, string> | null,
) {
  return content.replace(/!\[([^\]]*)]\((?:<)?([^)\s>]+)(?:>)?(\s+(?:"[^"]*"|'[^']*'))?\)/g, (full, alt, src, title = '') => {
    if (isDocumentAttachment(src)) {
      const resolved = resolveImageSource(src, imageKey, imageUrl, figureUrls)
      const label = alt || fileNameOf(src)
      const href = resolved || src
      const wrapped = /[\s()]/.test(href) ? `<${href}>` : href
      return `[${label}](${wrapped})`
    }
    const resolved = resolveImageSource(src, imageKey, imageUrl, figureUrls)
    if (!resolved || resolved === src) return full
    const wrapped = /[\s()]/.test(resolved) ? `<${resolved}>` : resolved
    return `![${alt}](${wrapped}${title})`
  })
}

export function rewriteMarkdownFileSources(
  content: string,
  imageKey?: string | null,
  imageUrl?: string | null,
  figureUrls?: Record<string, string> | null,
) {
  return content.replace(/(?<!!)\[([^\]]*)]\((?:<)?([^)\s>]+)(?:>)?(\s+(?:"[^"]*"|'[^']*'))?\)/g, (full, title, src, extra = '') => {
    if (!isDocumentAttachment(src)) return full
    const resolved = resolveImageSource(src, imageKey, imageUrl, figureUrls)
    if (!resolved || resolved === src) return full
    const wrapped = /[\s()]/.test(resolved) ? `<${resolved}>` : resolved
    return `[${title}](${wrapped}${extra})`
  })
}

export function rewriteMarkdownImages(
  html: string,
  imageKey?: string | null,
  imageUrl?: string | null,
  figureUrls?: Record<string, string> | null,
) {
  return decorateDocumentLinks(html.replace(/<img\b([^>]*?)src=(["'])([^"']+)\2([^>]*)>/gi, (full, attrs, quote, src, after) => {
    const resolved = resolveImageSource(src, imageKey, imageUrl, figureUrls)
    if (!resolved) return `<span>${escapeAssignmentHtml(fileNameOf(src))}</span>`
    return `<img${attrs}src=${quote}${resolved}${quote}${after}>`
  }).replace(/<a\b([^>]*?)href=(["'])([^"']+)\2/gi, (full, attrs, quote, href) => {
    const resolved = resolveImageSource(href, imageKey, imageUrl, figureUrls)
    if (!resolved) return `<a${attrs}`
    return `<a${attrs}href=${quote}${resolved}${quote}`
  }), figureUrls)
}

function decorateDocumentLinks(html: string, figureUrls?: Record<string, string> | null) {
  return html.replace(/<a\b([^>]*?)href=(["'])([^"']+)\2([^>]*)>/gi, (full, before, quote, href, after) => {
    const mappedName = Object.entries(figureUrls ?? {}).find(([, url]) => url === href)?.[0]
    const filename = [mappedName, href].map((value) => fileNameOf(value ?? '')).find((name) => isDocumentAttachment(name)) ?? ''
    if (!isDocumentAttachment(href) && !isDocumentAttachment(mappedName)) return full
    if (/assignment-file-chip/.test(`${before}${after}`)) return full
    const kind = /\.docx$/i.test(filename) ? 'docx' : 'pdf'
    const extraTarget = /target=/i.test(`${before}${after}`) ? '' : ' target="_blank" rel="noopener noreferrer"'
    const extraFile = /data-assignment-file=/i.test(`${before}${after}`) || !filename
      ? ''
      : ` data-assignment-file="${filename.replace(/"/g, '&quot;')}"`
    return `<a class="assignment-file-chip is-${kind}"${before}href=${quote}${href}${quote}${after}${extraTarget}${extraFile}>`
  })
}

function stripDangerousHtml(html: string) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '')
}

export function repairAssignmentLatex(value: string) {
  if (!value) return value
  let next = value
  for (let pass = 0; pass < 3; pass += 1) {
    const repaired = next
      .replace(/\\textbackslash\s?/g, '\\')
      .replace(/\\textbraceleft\s?/g, '{')
      .replace(/\\textbraceright\s?/g, '}')
      .replace(/\\lbrace\s?/g, '{')
      .replace(/\\rbrace\s?/g, '}')
      .replace(/\\lbrack\s?/g, '[')
      .replace(/\\rbrack\s?/g, ']')
      .replace(/\\textasciicircum\s?/g, '^')
      .replace(/\\textasciitilde\s?/g, '~')
    if (repaired === next) break
    next = repaired
  }
  return next
    .replace(/\\[ \t]+(?=[a-zA-Z])/g, '\\')
    .replace(/\\begin\s*\{\s*/g, '\\begin{')
    .replace(/\\end\s*\{\s*/g, '\\end{')
}

export function looksLikeEscapedMathlive(value: string) {
  return /\\textbackslash|\\textbraceleft|\\textbraceright/.test(value)
}

/** Mathpix only treats `$x$` as math; MathLive often emits `$ x $`. */
export function compactAssignmentMathDelimiters(value: string) {
  if (!value) return value
  let result = ''
  let index = 0
  while (index < value.length) {
    if (value[index] === '\\' && index + 1 < value.length) {
      result += value[index] + value[index + 1]
      index += 2
      continue
    }
    if (value[index] !== '$') {
      result += value[index]
      index += 1
      continue
    }
    const display = value[index + 1] === '$'
    const fence = display ? '$$' : '$'
    const start = index + fence.length
    const end = value.indexOf(fence, start)
    if (end === -1) {
      result += value.slice(index)
      break
    }
    result += `${fence}${value.slice(start, end).trim()}${fence}`
    index = end + fence.length
  }
  return result
}

/**
 * An answer that is only a number must stay text. Markdown reads "10." as an empty numbered-list item and "- 1." / "- 2"
 * (a minus written with a space, as in imported exams) as a bullet, so the number or its sign disappears.
 */
function escapeLoneNumber(content: string) {
  const negative = content.match(/^\s*[-\u2212]\s*(\d+(?:[.,]\d+)?)([.)])?\s*$/)
  if (negative) return `\\-${negative[1]}${negative[2] ? `\\${negative[2]}` : ''}`
  return content.replace(/^(\s*\d+)([.)])(\s*)$/, '$1\\$2$3')
}

export function prepareAssignmentMarkdown(content: string) {
  content = escapeLoneNumber(content || '')
  const repaired = looksLikeEscapedMathlive(content || '') ? repairAssignmentLatex(content || '') : (content || '')
  return compactAssignmentMathDelimiters(repaired)
}

export function renderMathpixHtml(model: MathpixMarkdownModelApi, content: string) {
  return stripDangerousHtml(model.markdownToHTML(content, {
    htmlTags: true,
    htmlSanitize: HTML_SANITIZE,
    centerTables: true,
    enableCodeBlockRuleForLatexCommands: true,
    openLinkInNewWindow: true,
    // Typographer turns (p) into §, (c) into ©: "mặt phẳng (P)" written outside $...$ must stay (P).
    typographer: false,
  }))
}

export function renderAssignmentHtml(
  content: string,
  imageKey?: string | null,
  imageUrl?: string | null,
  figureUrls?: Record<string, string> | null,
) {
  const model = getCachedMathpixMarkdown()
  if (!model) return null
  try {
    const prepared = rewriteMarkdownFileSources(
      rewriteMarkdownImageSources(prepareAssignmentMarkdown(content || ''), imageKey, imageUrl, figureUrls),
      imageKey,
      imageUrl,
      figureUrls,
    )
    const html = rewriteMarkdownImages(renderMathpixHtml(model, prepared), imageKey, imageUrl, figureUrls)
    return html.trim() ? html : escapeAssignmentHtml(prepared)
  } catch (error) {
    logger.error('markdown_render_failed', { error })
    return escapeAssignmentHtml(content || '')
  }
}
