export function EditorSaveIndicator({
  dirty,
  saving,
  error,
}: {
  dirty: boolean
  saving: boolean
  error?: string | null
}) {
  if (saving) return <em className="teacher-assignment-workflow__save-indicator">Đang lưu…</em>
  if (error) return <em className="teacher-assignment-workflow__save-indicator is-dirty" title={error}>Chưa lưu</em>
  if (dirty) return <em className="teacher-assignment-workflow__save-indicator is-dirty">Đang có thay đổi</em>
  return <em className="teacher-assignment-workflow__save-indicator is-saved">Đã lưu</em>
}
