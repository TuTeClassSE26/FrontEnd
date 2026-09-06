export function EditorSaveIndicator({ dirty, saving }: { dirty: boolean; saving: boolean }) {
  if (saving) return <em className="teacher-assignment-workflow__save-indicator">Đang lưu…</em>
  if (dirty) return <em className="teacher-assignment-workflow__save-indicator is-dirty">Chưa lưu</em>
  return <em className="teacher-assignment-workflow__save-indicator is-saved">Đã lưu</em>
}
