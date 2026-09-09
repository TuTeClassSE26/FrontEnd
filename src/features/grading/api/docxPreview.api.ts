import { apiClient } from '@/services/api/apiClient'
import type { DocxStructuredPreviewDto } from '../types/docxPreview.types'

export async function getStructuredDocxPreview() {
  return (await apiClient.get<DocxStructuredPreviewDto>('/api/demo/docx-preview/structured')).data
}
