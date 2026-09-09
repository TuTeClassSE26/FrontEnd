import { useQuery } from '@tanstack/react-query'
import { getStructuredDocxPreview } from '../api/docxPreview.api'

const structuredKey = ['grading', 'docx-preview', 'structured'] as const

export function useStructuredDocxPreview(enabled: boolean) {
  return useQuery({ queryKey: structuredKey, queryFn: getStructuredDocxPreview, enabled, staleTime: Infinity, retry: 1 })
}
