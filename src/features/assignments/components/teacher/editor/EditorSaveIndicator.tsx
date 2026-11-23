export function EditorSaveIndicator({
  dirty,
  saving,
  error,
  manual = false,
}: {
  dirty: boolean
  saving: boolean
  error?: string | null
  /** Edits are saved on "Xong" rather than automatically: say so while something is unsaved. */
  manual?: boolean
}) {
  if (saving) return <em className="teacher-assignment-workflow__save-indicator">Đang lưu…</em>
  if (error) return <em className="teacher-assignment-workflow__save-indicator is-dirty" title={error}>Chưa lưu</em>
  if (dirty && manual) return <em className="teacher-assignment-workflow__save-indicator is-dirty" title="Bấm Xong để lưu câu hỏi và barem">Chưa lưu · bấm Xong để lưu</em>
  if (dirty) return <em className="teacher-assignment-workflow__save-indicator is-dirty">Đang có thay đổi</em>
  return <em className="teacher-assignment-workflow__save-indicator is-saved">Đã lưu</em>
}
