import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const STORAGE_KEY = 'teacher-open-class-id'
const CLASS_PATH = /^\/classes\/([^/]+)/
const RESERVED_CLASS_SEGMENTS = new Set(['new', 'students'])

export function readClassIdFromLocation(pathname: string, search: string) {
  const fromQuery = new URLSearchParams(search).get('classId')?.trim() ?? ''
  if (fromQuery) return fromQuery
  const match = pathname.match(CLASS_PATH)
  if (!match) return ''
  const segment = decodeURIComponent(match[1])
  if (RESERVED_CLASS_SEGMENTS.has(segment)) return ''
  return segment
}

export function useOpenTeacherClassId() {
  const location = useLocation()
  const fromUrl = readClassIdFromLocation(location.pathname, location.search)
  useEffect(() => {
    if (fromUrl) sessionStorage.setItem(STORAGE_KEY, fromUrl)
  }, [fromUrl])
  if (fromUrl) return fromUrl
  return sessionStorage.getItem(STORAGE_KEY) ?? ''
}
