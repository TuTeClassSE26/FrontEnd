import { useCallback, type ReactNode } from 'react'
import { assignmentImportApi } from '../../../api/assignmentImport.api'
import {
  AssignmentEditorMediaProvider as SharedAssignmentEditorMediaProvider,
  uploadEditorFigure as uploadSharedEditorFigure,
} from '@/shared/components/question-content/rich-editor/editorMedia'

export {
  EXAM_IMPORT_DOCUMENT_ACCEPT,
  EXAM_IMPORT_FIGURE_ACCEPT,
  EXAM_IMPORT_IMAGE_ACCEPT,
  MAX_EXAM_IMPORT_FIGURE_BYTES,
  QuestionMediaBridge,
  isAllowedFigureFile,
  isDocumentAttachmentFile,
  useAssignmentEditorMedia,
} from '@/shared/components/question-content/rich-editor/editorMedia'
export type { AssignmentEditorMediaValue, EditorFigureUpload } from '@/shared/components/question-content/rich-editor/editorMedia'

export function AssignmentEditorMediaProvider({
  jobId,
  figureUrls,
  children,
}: {
  jobId?: string
  figureUrls?: Record<string, string>
  children: ReactNode
}) {
  const uploadFigure = useCallback(async (file: File) => {
    if (!jobId) throw new Error('Thiếu phiên nhập đề để tải tệp.')
    return assignmentImportApi.uploadFigure(jobId, file)
  }, [jobId])
  return (
    <SharedAssignmentEditorMediaProvider
      jobId={jobId}
      figureUrls={figureUrls}
      uploadFigure={jobId ? uploadFigure : undefined}
    >
      {children}
    </SharedAssignmentEditorMediaProvider>
  )
}

export async function uploadEditorFigure(file: File, jobId?: string) {
  if (!jobId) return uploadSharedEditorFigure(file)
  return uploadSharedEditorFigure(file, {
    uploadFigure: (item) => assignmentImportApi.uploadFigure(jobId, item),
  })
}
