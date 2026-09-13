import type { MaterialFile, MaterialFolder, SortOption } from '../types/material.types'

export function formatDate(dateString: string): string {
  if (!dateString) return ''
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return dateString
  return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`
}

export function parseSizeInBytes(sizeStr?: string): number {
  if (!sizeStr) return 0
  const match = sizeStr.trim().match(/^([\d.]+)\s*(KB|MB|GB|Bytes)?$/i)
  if (!match) return 0
  const val = Number.parseFloat(match[1])
  const unit = (match[2] || 'KB').toUpperCase()
  if (unit === 'MB') return val * 1024 * 1024
  if (unit === 'GB') return val * 1024 * 1024 * 1024
  if (unit === 'KB') return val * 1024
  return val
}

export function sortMaterials(files: MaterialFile[], sortOption: SortOption): MaterialFile[] {
  const list = [...files]
  switch (sortOption) {
    case 'name_asc':
      return list.sort((a, b) => a.title.localeCompare(b.title, 'vi'))
    case 'name_desc':
      return list.sort((a, b) => b.title.localeCompare(a.title, 'vi'))
    case 'date_desc':
      return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    case 'date_asc':
      return list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    case 'size_desc':
      return list.sort((a, b) => parseSizeInBytes(b.fileSize) - parseSizeInBytes(a.fileSize))
    default:
      return list
  }
}

export function filterMaterials(
  files: MaterialFile[],
  selectedFolderId: string | null,
  searchQuery: string,
): MaterialFile[] {
  return files.filter((file) => {
    const matchesFolder = file.folderId === selectedFolderId
    const matchesSearch = !searchQuery || file.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
    return matchesFolder && matchesSearch
  })
}

export function filterFolders(folders: MaterialFolder[], searchQuery: string): MaterialFolder[] {
  if (!searchQuery) return folders
  return folders.filter((f) => f.name.toLowerCase().includes(searchQuery.trim().toLowerCase()))
}
