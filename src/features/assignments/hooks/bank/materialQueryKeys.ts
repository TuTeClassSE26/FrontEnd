export const materialsQueryKeys = {
  all: ['materials'] as const,
  folders: (parentFolderId: string | null = null) => ['materials', 'folders', parentFolderId] as const,
  bank: (folderId: string | null, search: string, page = 1) => ['materials', 'bank', folderId, search, page] as const,
}
