export const materialEndpoints = {
  bank: '/api/assignments/bank',
  folders: '/api/assignments/folders',
  folderItem: (folderId: string) => `/api/assignments/folders/${encodeURIComponent(folderId)}`,
  folderParent: (folderId: string) => `/api/assignments/folders/${encodeURIComponent(folderId)}/parent`,
  materialFolder: (assignmentId: string) => `/api/assignments/${encodeURIComponent(assignmentId)}/folder`,
  upload: '/api/exam-imports',
} as const
