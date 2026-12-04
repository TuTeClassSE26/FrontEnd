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
/** Filter shown above a material list; "all" shows every group. */
export type MaterialFilter = 'all' | MaterialKind
export const materialFilterLabels: Record<MaterialFilter, string> = { all: 'Tất cả', media: materialFormats.media.label, docs: materialFormats.docs.label, links: materialFormats.links.label }
/** Every file type a teacher may upload; the server files each one into its group. */
export const uploadAccept = materialFormats.media.accept + ',' + materialFormats.docs.accept
export const uploadHint = 'Ảnh, video, PDF, Word, Excel, PowerPoint · ảnh/video tối đa 100 MB, tài liệu tối đa 25 MB'
const mimeTypes: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf',
  doc: 'application/msword', xls: 'application/vnd.ms-excel', ppt: 'application/vnd.ms-powerpoint',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
}
/** The group a file is filed into, from its extension (same rule as the server); null when it is not supported. */
export function materialKindOf(name: string): Exclude<MaterialKind, 'links'> | null {
  const type = mimeTypes[materialExtension(name)]
  if (!type) return null
  return type.startsWith('image/') || type.startsWith('video/') ? 'media' : 'docs'
}
export function validateMaterialFile(file: File): string | null {
  const kind = materialKindOf(file.name)
  if (!kind) return 'Định dạng không được hỗ trợ. Chỉ nhận ' + uploadHint.split(' · ')[0] + '.'
  if (!file.size) return 'File rỗng.'
  if (file.size > materialFormats[kind].limit) return kind === 'media' ? 'Ảnh/video quá dung lượng (tối đa 100 MB).' : 'Tài liệu quá dung lượng (tối đa 25 MB).'
  return null
}
export interface MaterialUploadProgress { index: number; total: number; fileName: string; percent: number }
export interface MaterialUploadResult { uploaded: LearningMaterial[]; failed: { fileName: string; reason: string }[] }
export function materialExtension(name: string | null | undefined) {
  const parts = (name || '').toLowerCase().split('.')
  return parts.length > 1 ? parts.pop() || '' : ''
}
export function materialMimeType(name: string | null | undefined): string | undefined {
  return mimeTypes[materialExtension(name)]
}
export type MaterialPreviewKind = 'image' | 'video' | 'pdf'
/** How a file can be shown inside the app; null means it can only be downloaded (Word, Excel, PowerPoint, links). */
export function previewKind(material: Pick<LearningMaterial, 'kind' | 'fileName' | 'title'>): MaterialPreviewKind | null {
  if (material.kind === 'links') return null
  const type = materialMimeType(material.fileName || material.title)
  if (type?.startsWith('image/')) return 'image'
  if (type?.startsWith('video/')) return 'video'
  return type === 'application/pdf' ? 'pdf' : null
}
export const materialsApi = {
  library: async (folderId: string | null, kind: string, search: string, page: number) =>
    (await apiClient.get<MaterialLibrary>('/api/materials/library', { params: { folderId: folderId || undefined, kind: kind || undefined, search: search || undefined, page } })).data,
  createFolder: async (name: string, parentFolderId: string | null) =>
    (await apiClient.post<MaterialFolder>('/api/materials/folders', { name, parentFolderId })).data,
  updateFolder: async (id: string, name: string, parentFolderId: string | null) => { await apiClient.put('/api/materials/folders/' + id, { name, parentFolderId }) },
  deleteFolder: async (id: string) => { await apiClient.delete('/api/materials/folders/' + id) },
  moveFile: async (id: string, folderId: string | null) => { await apiClient.patch('/api/materials/' + id + '/folder', { folderId }) },
  list: async (kind: MaterialFilter, search: string, page: number) =>
    (await apiClient.get<{ items: LearningMaterial[]; totalCount: number }>('/api/materials', { params: { kind: kind === 'all' ? undefined : kind, search: search || undefined, page } })).data,
  session: async (id: string) => (await apiClient.get<LearningMaterial[]>('/api/materials/sessions/' + id)).data,
  upload: async (file: File, sessionId: string | undefined, onProgress: (progress: number) => void, folderId?: string) => {
    const body = new FormData()
    body.append('file', file)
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
  /** The stored file as a blob, typed from its extension when the server only says octet-stream. */
  fetchFile: async (material: Pick<LearningMaterial, 'materialId' | 'fileName' | 'title'>) => {
    const response = await apiClient.get<Blob>('/api/materials/' + material.materialId + '/download', { responseType: 'blob', timeout: 180000 })
    const blob = response.data
    const type = materialMimeType(material.fileName || material.title)
    return type && (!blob.type || blob.type === 'application/octet-stream') ? new Blob([blob], { type }) : blob
  },
  download: async (material: Pick<LearningMaterial, 'materialId' | 'fileName' | 'title'>, file?: Blob) => {
    const url = URL.createObjectURL(file ?? await materialsApi.fetchFile(material))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = material.fileName || material.title
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  },
}

