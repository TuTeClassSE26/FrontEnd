import { joinEditorSegments,splitEditorSegments } from '@/shared/utils/mathliveContent'

// Persist identifiers only; file bytes and expiring preview URLs stay in memory.
const drafts = new Map<string, string>()
const storageKey = (questionId: string) => `tuteclass_rubric_reference_files_${questionId.toLowerCase()}`
export const getRubricReferenceDraft = (questionId: string) => {
  const current = drafts.get(questionId.toLowerCase())
  if (current !== undefined) return current
  try {
    return sessionStorage.getItem(storageKey(questionId)) ?? undefined
  } catch { return undefined }
}
export const setRubricReferenceDraft = (questionId: string, content: string) => {
  drafts.set(questionId.toLowerCase(), content)
  const managedFiles = joinEditorSegments(splitEditorSegments(content).filter(segment =>
    segment.kind === 'media' && segment.block.kind !== 'table'
    && /^teacher-reference-[0-9a-f-]{36}\.[a-z0-9]+$/i.test(segment.block.src)))
  try {
    if (managedFiles || !content.trim()) sessionStorage.setItem(storageKey(questionId), managedFiles)
    else sessionStorage.removeItem(storageKey(questionId))
  } catch { /* Storage failure must not prevent attachment editing or generation. */ }
}
