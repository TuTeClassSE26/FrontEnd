import dayjs, { type Dayjs } from 'dayjs'
import type { StudentSharedMaterial } from '../api/studentMaterials.api'

export type StudentMaterialFormat = 'pdf' | 'word' | 'excel' | 'ppt' | 'media' | 'link' | 'other'
export type StudentMaterialKind = '' | StudentSharedMaterial['kind']

export interface StudentMaterialFilters {
  search: string
  classId: string
  kind: StudentMaterialKind
  format: '' | StudentMaterialFormat
  /** Inclusive local bounds; null means no limit. */
  start: Dayjs | null
  end: Dayjs | null
}

export const studentMaterialFormatLabels: Record<StudentMaterialFormat, string> = {
  pdf: 'PDF',
  word: 'Word',
  excel: 'Excel',
  ppt: 'PowerPoint',
  media: 'Ảnh/video',
  link: 'Link',
  other: 'Khác',
}

export function studentMaterialFormat(material: Pick<StudentSharedMaterial, 'kind' | 'fileName'>): StudentMaterialFormat {
  if (material.kind === 'links') return 'link'
  if (material.kind === 'media') return 'media'
  const ext = material.fileName?.split('.').pop()?.toLowerCase()
  if (ext === 'pdf') return 'pdf'
  if (ext === 'doc' || ext === 'docx') return 'word'
  if (ext === 'xls' || ext === 'xlsx') return 'excel'
  if (ext === 'ppt' || ext === 'pptx') return 'ppt'
  return 'other'
}

/** Materials that match every filter, newest first. Dates compare on the student's local day. */
export function filterStudentMaterials(items: StudentSharedMaterial[], filters: StudentMaterialFilters) {
  const query = filters.search.trim().toLocaleLowerCase('vi')
  return items
    .filter(item => !filters.classId || item.classId === filters.classId)
    .filter(item => !filters.kind || item.kind === filters.kind)
    .filter(item => !filters.format || studentMaterialFormat(item) === filters.format)
    .filter(item => !query || item.title.toLocaleLowerCase('vi').includes(query))
    .filter(item => {
      const at = dayjs(item.createdAt)
      if (filters.start && at.isBefore(filters.start)) return false
      if (filters.end && at.isAfter(filters.end)) return false
      return true
    })
    .sort((a, b) => dayjs(b.createdAt).valueOf() - dayjs(a.createdAt).valueOf())
}

/** Classes that appear in the student's materials, in first-seen order. */
export function studentMaterialClasses(items: StudentSharedMaterial[]) {
  const names = new Map<string, string>()
  for (const item of items) if (!names.has(item.classId)) names.set(item.classId, item.className)
  return [...names].map(([value, label]) => ({ value, label }))
}

export function materialSizeLabel(size: number) {
  return size >= 1048576 ? `${(size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.ceil(size / 1024))} KB`
}
