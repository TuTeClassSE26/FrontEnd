import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export const MAX_EXAM_IMPORT_FIGURE_BYTES = 5 * 1024 * 1024
export const EXAM_IMPORT_IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp'
export const EXAM_IMPORT_DOCUMENT_ACCEPT = 'application/pdf,.pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document'
export const EXAM_IMPORT_FIGURE_ACCEPT = `${EXAM_IMPORT_IMAGE_ACCEPT},${EXAM_IMPORT_DOCUMENT_ACCEPT}`

export interface EditorFigureUpload {
  filename: string
  imageUrl: string
}

export interface AssignmentEditorMediaValue {
  jobId?: string
  imageKey?: string | null
  imageUrl?: string | null
  figureUrls: Record<string, string>
  registerFigure: (filename: string, imageUrl: string) => void
  uploadFigure?: (file: File) => Promise<EditorFigureUpload>
}

const AssignmentEditorMediaContext = createContext<AssignmentEditorMediaValue>({
  figureUrls: {},
  registerFigure: () => undefined,
})

export function QuestionMediaBridge({
  imageKey,
  imageUrl,
  children,
}: {
  imageKey?: string | null
  imageUrl?: string | null
  children: ReactNode
}) {
  const parent = useContext(AssignmentEditorMediaContext)
  const value = useMemo<AssignmentEditorMediaValue>(() => ({
    ...parent,
    imageKey,
    imageUrl,
  }), [imageKey, imageUrl, parent])
  return (
    <AssignmentEditorMediaContext.Provider value={value}>
      {children}
    </AssignmentEditorMediaContext.Provider>
  )
}

const EMPTY_FIGURE_URLS: Record<string, string> = {}

export function AssignmentEditorMediaProvider({
  jobId,
  figureUrls,
  uploadFigure,
  children,
}: {
  jobId?: string
  figureUrls?: Record<string, string>
  uploadFigure?: (file: File) => Promise<EditorFigureUpload>
  children: ReactNode
}) {
  const incoming = figureUrls ?? EMPTY_FIGURE_URLS
  const [urls, setUrls] = useState<Record<string, string>>(incoming)

  useEffect(() => {
    setUrls((current) => {
      const next = { ...incoming }
      for (const [name, url] of Object.entries(current)) {
        if (next[name] == null) next[name] = url
      }
      const keys = Object.keys(next)
      if (keys.length === Object.keys(current).length && keys.every((key) => current[key] === next[key])) {
        return current
      }
      return next
    })
  }, [incoming])

  const registerFigure = useCallback((filename: string, imageUrl: string) => {
    setUrls((current) => ({ ...current, [filename]: imageUrl }))
  }, [])

  const value = useMemo<AssignmentEditorMediaValue>(() => ({
    jobId,
    figureUrls: urls,
    registerFigure,
    uploadFigure,
  }), [jobId, registerFigure, uploadFigure, urls])

  return (
    <AssignmentEditorMediaContext.Provider value={value}>
      {children}
    </AssignmentEditorMediaContext.Provider>
  )
}

export function useAssignmentEditorMedia() {
  return useContext(AssignmentEditorMediaContext)
}

export function isAllowedFigureFile(file: File) {
  return /image\/(png|jpeg|webp)/i.test(file.type)
    || file.type === 'application/pdf'
    || /wordprocessingml\.document/i.test(file.type)
    || /\.(png|jpe?g|webp|pdf|docx)$/i.test(file.name)
}

export function isDocumentAttachmentFile(file: File) {
  return file.type === 'application/pdf'
    || /wordprocessingml\.document/i.test(file.type)
    || /\.(pdf|docx)$/i.test(file.name)
}

export async function uploadEditorFigure(
  file: File,
  media?: Pick<AssignmentEditorMediaValue, 'uploadFigure'>,
) {
  if (!isAllowedFigureFile(file)) {
    throw new Error('Chỉ chấp nhận PNG, JPEG, WEBP, PDF hoặc DOCX.')
  }
  if (file.size > MAX_EXAM_IMPORT_FIGURE_BYTES) {
    throw new Error('Tệp đính kèm không được lớn hơn 5 MB.')
  }
  if (media?.uploadFigure) return media.uploadFigure(file)
  const extension = file.name.match(/\.(png|jpe?g|webp|pdf|docx)$/i)?.[0]?.toLowerCase() ?? '.png'
  return {
    filename: `local-${crypto.randomUUID()}${extension === '.jpeg' ? '.jpg' : extension}`,
    imageUrl: URL.createObjectURL(file),
  }
}
