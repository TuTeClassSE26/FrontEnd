import { AssignmentRichTextEditor } from '@/shared/components/question-content/rich-editor/AssignmentRichTextEditor'
import { useRef } from 'react'

const ESSAY_FILE_ACCEPT = 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp,application/pdf,.pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document'

interface StudentEssayAnswerBoxProps {
  value: string
  onChange?: (value: string) => void
  readOnly?: boolean
  placeholder?: string
  uploading?: boolean
  onUploadFile?: (file: File) => void
  onFilePickerOpen?: () => void
  onFilePickerClose?: () => void
}

export function StudentEssayAnswerBox({
  value,
  onChange,
  readOnly = false,
  uploading = false,
  onUploadFile,
  onFilePickerOpen,
  onFilePickerClose,
}: StudentEssayAnswerBoxProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const valueRef = useRef(value)
  valueRef.current = value

  return (
    <>
      <AssignmentRichTextEditor
        label="Câu trả lời tự luận"
        value={value}
        onChange={(next) => {
          if (next === valueRef.current) return
          onChange?.(next)
        }}
        readOnly={readOnly}
        enableAttachments={false}
        externalAttachBusy={uploading}
        onExternalAttach={readOnly || !onUploadFile ? undefined : () => {
          onFilePickerOpen?.()
          try { fileInput.current?.click() } catch { onFilePickerClose?.() }
        }}
      />
      <input
        ref={(node) => { fileInput.current = node; if (node) node.oncancel = () => onFilePickerClose?.() }}
        type="file"
        accept={ESSAY_FILE_ACCEPT}
        hidden
        onChange={(event) => {
          onFilePickerClose?.()
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) onUploadFile?.(file)
        }}
      />
    </>
  )
}
