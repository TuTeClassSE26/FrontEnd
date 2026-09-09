import { apiClient } from '@/services/api/apiClient'
import type { DocxStructuredPreviewDto } from '../types/docxPreview.types'

const basePath = '/api/demo/docx-preview'

export async function getStructuredDocxPreview() {
  return (await apiClient.get<DocxStructuredPreviewDto>(`${basePath}/structured`)).data
}

export async function getLibreOfficeDocxPreview() {
  return (await apiClient.get<string>(`${basePath}/html`, { responseType: 'text', timeout: 35_000 })).data
}

export async function getDocxPreviewSource() {
  return (await apiClient.get<ArrayBuffer>(`${basePath}/source`, { responseType: 'arraybuffer' })).data
}
