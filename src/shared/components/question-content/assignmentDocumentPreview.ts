import { createContext } from 'react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { fileNameOf, isDocumentAttachment, resolveImageSource } from './mathpixMarkdown'

export type AssignmentDocumentKind = 'pdf' | 'docx'

export interface AssignmentDocumentTarget {
  url: string
  title: string
  kind: AssignmentDocumentKind
  previewUrl?: string | null
}

export const AssignmentDocumentPreviewContext = createContext<((target: AssignmentDocumentTarget) => void) | null>(null)

export function documentKindOf(source: string): AssignmentDocumentKind {
  return /\.docx$/i.test(fileNameOf(source)) ? 'docx' : 'pdf'
}

export function essayAttachmentDocumentTarget(file: {
  originalName: string
  contentType: string
  url: string
  previewUrl?: string | null
}): AssignmentDocumentTarget | null {
  if (file.contentType.startsWith('image/')) return null
  const isPdf = file.contentType.includes('pdf') || /\.pdf$/i.test(file.originalName)
  const isDocx = file.contentType.includes('word') || /\.docx$/i.test(file.originalName)
  if (!isPdf && !isDocx) return null
  return {
    url: file.url,
    title: file.originalName,
    kind: isDocx ? 'docx' : 'pdf',
    previewUrl: file.previewUrl ?? null,
  }
}

export function isUsablePreviewUrl(value: string | undefined) {
  if (!value) return false
  if (/^(?:data:|blob:)/i.test(value)) return true
  if (!/^https?:\/\//i.test(value)) return false
  try {
    const url = new URL(value)
    if (/\/(student|teacher)\/(assignments|attempts|exams)\b/i.test(url.pathname)) return false
    return true
  } catch {
    return false
  }
}

function lookupPreviewUrl(
  source: string,
  figurePreviewUrls?: Record<string, string> | null,
) {
  if (!source || !figurePreviewUrls) return undefined
  const name = fileNameOf(source)
  return figurePreviewUrls[source]
    ?? figurePreviewUrls[name]
    ?? Object.entries(figurePreviewUrls).find(([key]) => fileNameOf(key).toLowerCase() === name.toLowerCase())?.[1]
}

export function assignmentDocumentFromAnchor(
  anchor: HTMLAnchorElement,
  figureUrls?: Record<string, string> | null,
  figurePreviewUrls?: Record<string, string> | null,
): AssignmentDocumentTarget | null {
  const hrefAttr = anchor.getAttribute('href') ?? ''
  const fileAttr = anchor.getAttribute('data-assignment-file') ?? ''
  const title = (anchor.textContent ?? '').trim() || fileNameOf(fileAttr || hrefAttr || anchor.pathname)
  if (
    !anchor.classList.contains('assignment-file-chip')
    && !isDocumentAttachment(hrefAttr)
    && !isDocumentAttachment(fileAttr)
    && !isDocumentAttachment(anchor.pathname)
    && !isDocumentAttachment(title)
  ) {
    return null
  }

  const candidates = [fileAttr, hrefAttr, title, fileNameOf(hrefAttr), fileNameOf(anchor.pathname)]
  let url = ''
  for (const candidate of candidates) {
    if (!candidate) continue
    const resolved = resolveImageSource(candidate, null, null, figureUrls)
    if (isUsablePreviewUrl(resolved)) {
      url = resolved
      break
    }
  }

  const kindSource = fileAttr || hrefAttr || title || anchor.pathname
  const previewUrl = lookupPreviewUrl(fileAttr || hrefAttr || title, figurePreviewUrls)
    ?? lookupPreviewUrl(kindSource, figurePreviewUrls)
  return { url, title, kind: documentKindOf(kindSource), previewUrl }
}

export function interceptAssignmentDocumentClick(
  event: MouseEvent | ReactMouseEvent<Element>,
  onOpen: ((target: AssignmentDocumentTarget) => void) | null,
  figureUrls?: Record<string, string> | null,
  figurePreviewUrls?: Record<string, string> | null,
) {
  const target = event.target
  if (!(target instanceof Element)) return false
  const anchor = target.closest('a')
  if (!(anchor instanceof HTMLAnchorElement)) return false
  const documentTarget = assignmentDocumentFromAnchor(anchor, figureUrls, figurePreviewUrls)
  if (!documentTarget) return false
  event.preventDefault()
  event.stopPropagation()
  if (onOpen) {
    onOpen(documentTarget)
    return true
  }
  const openUrl = documentTarget.previewUrl || documentTarget.url
  if (isUsablePreviewUrl(openUrl)) {
    window.open(openUrl, '_blank', 'noopener,noreferrer')
  }
  return true
}

export function withPdfPage(url: string, pageNumber?: number | null, zoom?: string | null) {
  const hashIndex = url.indexOf('#')
  const base = hashIndex >= 0 ? url.slice(0, hashIndex) : url
  const parts: string[] = []
  if (typeof pageNumber === 'number' && pageNumber > 0) parts.push(`page=${pageNumber}`)
  if (zoom) parts.push(`zoom=${zoom}`)
  return parts.length ? `${base}#${parts.join('&')}` : base
}
