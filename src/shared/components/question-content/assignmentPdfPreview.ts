export function assignmentPdfSourceUrl(url: string) {
  const hashIndex = url.indexOf('#')
  return hashIndex >= 0 ? url.slice(0, hashIndex) : url
}

export function withPdfPage(url: string, pageNumber?: number | null, zoom?: string | null) {
  const base = assignmentPdfSourceUrl(url)
  const parts: string[] = []
  if (typeof pageNumber === 'number' && pageNumber > 0) parts.push(`page=${pageNumber}`)
  if (zoom) parts.push(`zoom=${zoom}`)
  return parts.length ? `${base}#${parts.join('&')}` : base
}
