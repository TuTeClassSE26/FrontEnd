import { env } from '@/config/env.config'

/**
 * Resolves an avatar URL to a complete, accessible URL.
 * Handles relative upload paths, obsolete localhost ports, and external URLs.
 */
export function resolveAvatarUrl(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null
  const trimmed = url.trim()
  if (!trimmed) return null

  // Data URLs or Blob URLs (e.g. preview)
  if (/^(?:data:|blob:)/i.test(trimmed)) return trimmed

  // Absolute HTTP/HTTPS URLs
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed)
      // If pointing to local /uploads/ directory with any host/port, normalize to configured env.apiUrl
      if (parsed.pathname.startsWith('/uploads/') || parsed.pathname.includes('/uploads/')) {
        const uploadPath = parsed.pathname.substring(parsed.pathname.indexOf('/uploads/'))
        return `${env.apiUrl}${uploadPath}${parsed.search}`
      }
    } catch {
      // Ignore URL parsing errors
    }
    return trimmed
  }

  // Relative path (e.g. "/uploads/avatars/..." or "uploads/avatars/...")
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return `${env.apiUrl}${cleanPath}`
}

/**
 * Extracts 2-letter uppercase initials from full name.
 * e.g. "Nguyễn Lan" -> "NL", "Bảo Khang" -> "BK", "Đức Anh" -> "ĐA"
 */
export function getAvatarInitials(name?: string | null): string {
  if (!name || typeof name !== 'string') return 'HS'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'HS'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

