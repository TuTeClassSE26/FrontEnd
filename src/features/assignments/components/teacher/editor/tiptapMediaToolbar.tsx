import { DeleteOutlined, VerticalAlignTopOutlined } from '@ant-design/icons'
import { EXAM_IMPORT_IMAGE_ACCEPT } from './assignmentEditorMedia'

export function MediaNodeToolbar({
  onReplace,
  onDelete,
  accept = EXAM_IMPORT_IMAGE_ACCEPT,
  replaceLabel = 'Thay hình',
}: {
  selected?: boolean
  onReplace?: (file: File) => void
  onDelete: () => void
  accept?: string
  replaceLabel?: string
}) {
  return (
    <div className="assignment-tiptap-media-actions" role="toolbar" aria-label="Chỉnh tệp đính kèm">
      {onReplace ? (
        <label className="assignment-tiptap-media-actions__btn" aria-label={replaceLabel} title={replaceLabel}>
          <VerticalAlignTopOutlined />
          <input
            type="file"
            accept={accept}
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) onReplace(file)
            }}
          />
        </label>
      ) : null}
      <button
        type="button"
        className="assignment-tiptap-media-actions__btn is-danger"
        aria-label="Xóa"
        title="Xóa"
        onMouseDown={(event) => event.preventDefault()}
        onClick={onDelete}
      >
        <DeleteOutlined />
      </button>
    </div>
  )
}
