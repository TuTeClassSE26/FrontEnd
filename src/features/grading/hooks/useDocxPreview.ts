import { useQuery } from '@tanstack/react-query'
import { getDocxPreviewSource, getLibreOfficeDocxPreview, getStructuredDocxPreview } from '../api/docxPreview.api'

const docxPreviewKeys = {
  structured: ['grading', 'docx-preview', 'structured'] as const,
  html: ['grading', 'docx-preview', 'libreoffice'] as const,
  source: ['grading', 'docx-preview', 'source'] as const,
}

export function useStructuredDocxPreview(enabled: boolean) {
  return useQuery({ queryKey: docxPreviewKeys.structured, queryFn: getStructuredDocxPreview, enabled, staleTime: Infinity, retry: 1 })
}

export function useLibreOfficeDocxPreview(enabled: boolean) {
  return useQuery({ queryKey: docxPreviewKeys.html, queryFn: getLibreOfficeDocxPreview, enabled, staleTime: Infinity, retry: 1 })
}

export function useDocxPreviewSource(enabled: boolean) {
  return useQuery({ queryKey: docxPreviewKeys.source, queryFn: getDocxPreviewSource, enabled, staleTime: Infinity, retry: 1 })
}

