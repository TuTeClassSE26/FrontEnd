export const materialEndpoints = {
  bank: '/api/assignments/bank',
  folders: '/api/assignments/folders',
  folderItem: (folderId: string) => `/api/assignments/folders/${encodeURIComponent(folderId)}`,
  folderParent: (folderId: string) => `/api/assignments/folders/${encodeURIComponent(folderId)}/parent`,
  materialFolder: (assignmentId: string) => `/api/assignments/${encodeURIComponent(assignmentId)}/folder`,
  bankItem: (assignmentId: string) => `/api/assignments/${encodeURIComponent(assignmentId)}/bank`,
  reuseTargets: (assignmentId: string) => `/api/assignments/${encodeURIComponent(assignmentId)}/reuse-targets`,
  bankDraft: (assignmentId: string) => `/api/assignments/${encodeURIComponent(assignmentId)}/bank-draft`,
  reuse: (assignmentId: string) => `/api/assignments/${encodeURIComponent(assignmentId)}/reuse`,
  upload: '/api/exam-imports',
} as const
