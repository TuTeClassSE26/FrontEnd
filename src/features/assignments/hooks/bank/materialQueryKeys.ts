export const materialsQueryKeys = {
  all: ['materials'] as const,
  folders: (parentFolderId: string | null = null) => ['materials', 'folders', parentFolderId] as const,
  bank: (folderId: string | null, search: string, page = 1, forClassId: string | null = null) => ['materials', 'bank', folderId, search, page, forClassId] as const,
  detail: (assignmentId: string) => ['materials', 'detail', assignmentId] as const,
  reuseTargets: (assignmentId: string) => ['materials', 'reuse-targets', assignmentId] as const,
}
