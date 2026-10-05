import '@/shared/components/question-content/assignment-rich-content.css'
import { fileNameOf,resolveImageSource } from '@/shared/components/question-content/mathpixMarkdown'
import type { EditorFileAttachment } from '@/shared/utils/mathliveContent'
import { DeleteOutlined,FileImageOutlined,FilePdfOutlined,FileWordOutlined,PlusOutlined } from '@ant-design/icons'
import { Modal } from 'antd'
import { useRef,useState } from 'react'
import { EXAM_IMPORT_DOCUMENT_ACCEPT,EXAM_IMPORT_FIGURE_ACCEPT,useAssignmentEditorMedia } from './assignmentEditorMedia'

export function AssignmentFileTray({
  files,
  label,
  onAdd,
  onRemove,
  resolveAttachment,
  includeImages = false,
  readOnly = false,
}: {
  files: EditorFileAttachment[]
  label: string
  onAdd: (file: File) => void
  onRemove: (src: string) => void
  resolveAttachment?: (src: string) => string | undefined
  includeImages?: boolean
  readOnly?: boolean
}) {
  const media = useAssignmentEditorMedia()
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<{ url: string; title: string; kind: string } | null>(null)
  if (!files.length) return null

  return (
    <div className="assignment-file-tray">
      <strong>{files.length} file</strong>
      <div className="assignment-file-tray__list">
        {files.map((file) => {
          const kind = /\.docx$/i.test(fileNameOf(file.src)) ? 'docx' : /\.pdf$/i.test(fileNameOf(file.src)) ? 'pdf' : 'image'
          const resolved = resolveAttachment?.(file.src) ?? resolveImageSource(file.src, media.imageKey, media.imageUrl, media.figureUrls)
          return (
            <a
              key={file.src}
              className={`assignment-file-tile is-${kind}`}
              href={resolved || undefined}
              target="_blank"
              rel="noopener noreferrer"
              title={file.title}
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                if (resolved) setPreview({ url: resolved, title: file.title, kind })
              }}
            >
              {!readOnly && <button
                type="button"
                className="assignment-file-tile__remove"
                aria-label={`Xóa ${file.title}`}
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  onRemove(file.src)
                }}
              >
                <DeleteOutlined />
              </button>}
              <span className="assignment-file-tile__icon" aria-hidden>
                {kind === 'docx' ? <FileWordOutlined /> : kind === 'pdf' ? <FilePdfOutlined /> : <FileImageOutlined />}
              </span>
              <span className="assignment-file-tile__name">{file.title}</span>
            </a>
          )
        })}
        {!readOnly && <button
          type="button"
          className="assignment-file-tile is-add"
          aria-label={`Thêm ${includeImages ? 'hình hoặc tệp' : 'PDF hoặc DOCX'} vào ${label}`}
          onClick={() => input.current?.click()}
        >
          <PlusOutlined />
        </button>}
        <input
          ref={input}
          type="file"
          accept={includeImages ? EXAM_IMPORT_FIGURE_ACCEPT : EXAM_IMPORT_DOCUMENT_ACCEPT}
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) onAdd(file)
          }}
        />
      </div>
      <Modal open={Boolean(preview)} title={preview?.title} onCancel={() => setPreview(null)} footer={null} width={900}>
        {preview?.kind === 'image' ? <img src={preview.url} alt={preview.title} style={{ maxWidth: '100%', maxHeight: '70vh', display: 'block', margin: 'auto' }} />
          : preview?.kind === 'pdf' ? <iframe src={preview.url} title={preview.title} style={{ width: '100%', height: '70vh', border: 0 }} />
          : preview ? <p>Tệp Word chưa có bản PDF để xem trước. <a href={preview.url} target="_blank" rel="noopener noreferrer">Mở hoặc tải tệp</a></p> : null}
      </Modal>
    </div>
  )
}
