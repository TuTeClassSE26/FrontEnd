import { apiClient } from '@/services/api/apiClient'

export type MaterialKind = 'media' | 'docs' | 'links'
export interface LearningMaterial {
  materialId: string
  title: string
  fileName: string | null
  kind: MaterialKind
  fileSize: number
  createdAt: string
  link: string | null
  folderId?: string | null
}
export interface MaterialFolder { folderId: string; parentFolderId: string | null; name: string }
export interface MaterialLibrary { folders: MaterialFolder[]; files: { items: LearningMaterial[]; totalCount: number } }
export const materialFormats = {
  media: { label: 'Ảnh & video', accept: '.jpg,.jpeg,.png,.webp,.mp4,.webm', hint: 'JPG, JPEG, PNG, WEBP, MP4, WEBM · tối đa 100 MB', limit: 100 * 1024 * 1024 },
  docs: { label: 'Tài liệu', accept: '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx', hint: 'PDF, Word, Excel, PowerPoint · tối đa 25 MB', limit: 25 * 1024 * 1024 },
  links: { label: 'Link', accept: '', hint: 'Liên kết HTTP hoặc HTTPS', limit: 0 },
} as const
export function validateMaterialFile(file: File, kind: MaterialKind): string | null {
  const format = materialFormats[kind]
  const extension = '.' + file.name.split('.').pop()?.toLowerCase()
  if (!format.accept.split(',').includes(extension)) return 'File không đúng nhóm đã chọn. ' + format.hint
  if (!file.size || file.size > format.limit) return 'File rỗng hoặc quá dung lượng. ' + format.hint
  return null
}
export const materialsApi = {
  library: async (folderId: string | null, kind: string, search: string, page: number) =>
    (await apiClient.get<MaterialLibrary>('/api/materials/library', { params: { folderId: folderId || undefined, kind: kind || undefined, search: search || undefined, page } })).data,
  createFolder: async (name: string, parentFolderId: string | null) =>
    (await apiClient.post<MaterialFolder>('/api/materials/folders', { name, parentFolderId })).data,
  updateFolder: async (id: string, name: string, parentFolderId: string | null) => { await apiClient.put('/api/materials/folders/' + id, { name, parentFolderId }) },
  deleteFolder: async (id: string) => { await apiClient.delete('/api/materials/folders/' + id) },
  moveFile: async (id: string, folderId: string | null) => { await apiClient.patch('/api/materials/' + id + '/folder', { folderId }) },
  list: async (kind: MaterialKind, search: string, page: number) =>
    (await apiClient.get<{ items: LearningMaterial[]; totalCount: number }>('/api/materials', { params: { kind, search: search || undefined, page } })).data,
  session: async (id: string) => (await apiClient.get<LearningMaterial[]>('/api/materials/sessions/' + id)).data,
  upload: async (file: File, kind: MaterialKind, sessionId: string | undefined, onProgress: (progress: number) => void, folderId?: string) => {
    const body = new FormData()
    body.append('file', file)
    body.append('kind', kind)
    if (sessionId) body.append('sessionId', sessionId)
    if (folderId) body.append('folderId', folderId)
    return (await apiClient.post<LearningMaterial>('/api/materials/upload', body, {
      timeout: 180000,
      onUploadProgress: event => onProgress(Math.round(event.loaded * 100 / (event.total || file.size))),
    })).data
  },
  link: async (title: string, url: string, sessionId?: string, folderId?: string) =>
    (await apiClient.post('/api/materials/links', { title, url, sessionId, folderId })).data,
  attach: async (sessionId: string, id: string) => { await apiClient.put('/api/materials/sessions/' + sessionId + '/' + id) },
  detach: async (sessionId: string, id: string) => { await apiClient.delete('/api/materials/sessions/' + sessionId + '/' + id) },
  rename: async (id: string, title: string) => { await apiClient.patch('/api/materials/' + id, { title }) },
  remove: async (id: string) => { await apiClient.delete('/api/materials/' + id) },
  download: async (material: LearningMaterial) => {
    const response = await apiClient.get<Blob>('/api/materials/' + material.materialId + '/download', { responseType: 'blob', timeout: 180000 })
    const url = URL.createObjectURL(response.data)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = material.fileName || material.title
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  },
}
