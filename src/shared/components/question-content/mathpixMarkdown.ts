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
    a: ['href', 'name', 'target', 'rel'],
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
  allowedSchemes: ['http', 'https', 'data'],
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

function isAbsoluteAsset(value: string) {
  return /^(?:https?:|data:|blob:)/i.test(value)
}

export function resolveImageSource(source: string | undefined, imageKey?: string | null, imageUrl?: string | null) {
  if (!source) return imageUrl ?? ''
  if (isAbsoluteAsset(source)) return source
  if (imageUrl && (!imageKey || fileNameOf(source) === fileNameOf(imageKey))) return imageUrl
  return source
}

export function containsMarkdownImage(content: string, imageKey?: string | null) {
  const sources = Array.from(content.matchAll(/!\[[^\]]*]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g), (match) => match[1])
  if (!imageKey) return sources.length > 0
  return sources.some((source) => fileNameOf(source) === fileNameOf(imageKey))
}

export function rewriteMarkdownImages(html: string, imageKey?: string | null, imageUrl?: string | null) {
  return html.replace(/<img\b([^>]*?)src=(["'])([^"']+)\2/gi, (full, attrs, quote, src) => {
    const resolved = resolveImageSource(src, imageKey, imageUrl)
    if (!resolved) return full
    return `<img${attrs}src=${quote}${resolved}${quote}`
  })
}

function stripDangerousHtml(html: string) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '')
}

export function renderMathpixHtml(model: MathpixMarkdownModelApi, content: string) {
  return stripDangerousHtml(model.markdownToHTML(content, {
    htmlTags: true,
    htmlSanitize: HTML_SANITIZE,
    openLinkInNewWindow: true,
  }))
}

export function renderAssignmentHtml(content: string, imageKey?: string | null, imageUrl?: string | null) {
  const model = getCachedMathpixMarkdown()
  if (!model) return null
  try {
    const html = rewriteMarkdownImages(renderMathpixHtml(model, content || ''), imageKey, imageUrl)
    return html.trim() ? html : escapeAssignmentHtml(content || '')
  } catch (error) {
    console.error('Failed to render assignment markdown', error)
    return escapeAssignmentHtml(content || '')
  }
}
