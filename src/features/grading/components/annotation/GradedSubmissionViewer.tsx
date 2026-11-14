import { FileTextOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import type { DocxStructuredPreviewDto } from '../../types/docxPreview.types'
import type { SubmissionAttachment, SubmissionFileKind } from '../../types/submissionAnnotation.types'
import type { ReadonlyReviewFile, ReadonlyReviewLayer } from './ReadonlySubmissionMarks'
import { SubmissionAnnotationWorkspace } from './SubmissionAnnotationWorkspace'

const DocxSubmissionPreview = lazy(async () => {
  const module = await import('../docx-preview/DocxSubmissionPreview')
  return { default: module.DocxSubmissionPreview }
})

interface Props {
  files: ReadonlyReviewFile[]
  assignmentId: string
  attemptId: string
  questionId: string
  loadFile: (attachmentId: string) => Promise<Blob>
  loadDocx: (attachmentId: string) => Promise<DocxStructuredPreviewDto>
}

function viewerKind(kind: string): SubmissionFileKind | null {
  if (kind === 'images' || kind === 'pdf' || kind === 'docx_preview') return kind
  return null
}

function toImageAttachment(file: ReadonlyReviewFile): SubmissionAttachment {
  return {
    attachmentId: file.attachmentId,
    kind: 'images',
    title: file.originalName,
    description: '',
    imageUrls: file.url ? [file.url] : undefined,
    pageCount: 1,
  }
}

export function GradedSubmissionViewer({ files, assignmentId, attemptId, questionId, loadFile, loadDocx }: Props) {
  const [openId, setOpenId] = useState<string | null>(null)
  const loadFileRef = useRef(loadFile)
  const loadDocxRef = useRef(loadDocx)
  loadFileRef.current = loadFile
  loadDocxRef.current = loadDocx
  const stableLoadFile = useCallback((attachmentId: string) => loadFileRef.current(attachmentId), [])
  const stableLoadDocx = useCallback((attachmentId: string) => loadDocxRef.current(attachmentId), [])
  const images = files.filter(item => viewerKind(item.kind) === 'images')
  const documents = files.filter(item => {
    const kind = viewerKind(item.kind)
    return kind === 'pdf' || kind === 'docx_preview'
  })
  const file = documents.find(item => item.attachmentId === openId) ?? null
  const kind = file ? viewerKind(file.kind) : null
  const imageAttachments = images.map(toImageAttachment)
  const imageLayers = Object.fromEntries(images.map(item => [item.attachmentId, item.layers ?? []])) as Record<string, ReadonlyReviewLayer[]>
  const pageCount = Math.max(1, ...(file?.layers ?? []).map(layer => layer.pageIndex + 1))
  const attachment: SubmissionAttachment | null = file && kind === 'pdf'
    ? {
      attachmentId: file.attachmentId,
      kind: 'pdf',
      title: file.originalName,
      description: '',
      pageCount,
    }
    : null
  const several = images.length > 0 && documents.length > 0 || documents.length > 1

  return <>
    <div className="graded-submission-viewer">
      {images.length > 0 && (
        <Button icon={<FileTextOutlined />} onClick={() => setOpenId('images')}>Xem bài chấm</Button>
      )}
      {documents.map(item => (
        <Button key={item.attachmentId} icon={<FileTextOutlined />} title={item.originalName} onClick={() => setOpenId(item.attachmentId)}>
          {several ? `Xem bài chấm · ${item.originalName}` : 'Xem bài chấm'}
        </Button>
      ))}
    </div>
    {openId === 'images' && imageAttachments[0] && (
      <SubmissionAnnotationWorkspace
        open
        attachment={imageAttachments[0]}
        imageAttachments={imageAttachments}
        context={{ assignmentId, studentId: '', questionId, attemptId }}
        score={null}
        maxScore={0}
        onSaveScore={() => undefined}
        onClose={() => setOpenId(null)}
        readOnly
        readOnlyLayersByAttachment={imageLayers}
      />
    )}
    {attachment && (
      <SubmissionAnnotationWorkspace
        open
        attachment={attachment}
        context={{ assignmentId, studentId: '', questionId, attemptId }}
        score={null}
        maxScore={0}
        onSaveScore={() => undefined}
        onClose={() => setOpenId(null)}
        readOnly
        loadFile={stableLoadFile}
        readOnlyLayers={file?.layers}
      />
    )}
    {file && kind === 'docx_preview' && (
      <Suspense fallback={null}>
        <DocxSubmissionPreview
          open
          fileName={file.originalName}
          onClose={() => setOpenId(null)}
          attachmentId={file.attachmentId}
          attemptId={attemptId}
          context={{ assignmentId, studentId: '', questionId }}
          readOnly
          loadPreview={() => stableLoadDocx(file.attachmentId)}
          readOnlyLayers={file.layers}
        />
      </Suspense>
    )}
  </>
}
