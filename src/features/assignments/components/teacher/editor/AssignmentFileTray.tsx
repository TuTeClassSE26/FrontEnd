import { DeleteOutlined, FilePdfOutlined, FileWordOutlined, PlusOutlined } from '@ant-design/icons'
import { useRef } from 'react'
import { fileNameOf, resolveImageSource } from '@/shared/components/question-content/mathpixMarkdown'
import { EXAM_IMPORT_DOCUMENT_ACCEPT, useAssignmentEditorMedia } from './assignmentEditorMedia'
import type { EditorFileAttachment } from './mathliveContent'
import '@/shared/components/question-content/assignment-rich-content.css'

export function AssignmentFileTray({
  files,
  label,
  onAdd,
  onRemove,
}: {
  files: EditorFileAttachment[]
  label: string
  onAdd: (file: File) => void
  onRemove: (src: string) => void
}) {
  const media = useAssignmentEditorMedia()
  const input = useRef<HTMLInputElement>(null)
  if (!files.length) return null

  return (
    <div className="assignment-file-tray">
      <strong>{files.length} file</strong>
      <div className="assignment-file-tray__list">
        {files.map((file) => {
          const kind = /\.docx$/i.test(fileNameOf(file.src)) ? 'docx' : 'pdf'
          const resolved = resolveImageSource(file.src, media.imageKey, media.imageUrl, media.figureUrls)
          return (
            <a
              key={file.src}
              className={`assignment-file-tile is-${kind}`}
              href={resolved || undefined}
              target="_blank"
              rel="noopener noreferrer"
              title={file.title}
              onClick={(event) => {
                if (!resolved) event.preventDefault()
              }}
            >
              <button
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
              </button>
              <span className="assignment-file-tile__icon" aria-hidden>
                {kind === 'docx' ? <FileWordOutlined /> : <FilePdfOutlined />}
              </span>
              <span className="assignment-file-tile__name">{file.title}</span>
            </a>
          )
        })}
        <button
          type="button"
          className="assignment-file-tile is-add"
          aria-label={`Thêm PDF hoặc DOCX vào ${label}`}
          onClick={() => input.current?.click()}
        >
          <PlusOutlined />
        </button>
        <input
          ref={input}
          type="file"
          accept={EXAM_IMPORT_DOCUMENT_ACCEPT}
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) onAdd(file)
          }}
        />
      </div>
    </div>
  )
}
