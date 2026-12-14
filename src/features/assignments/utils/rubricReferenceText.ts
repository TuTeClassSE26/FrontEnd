import { joinEditorSegments, splitEditorSegments } from '@/shared/utils/mathliveContent'

/**
 * The teacher's solution text with the text read from its attached files appended. Embedded files of the
 * typed input are dropped (their content is now the appended text); text and tables are kept.
 */
export function withAttachmentText(referenceInput: string, attachmentContent: string): string {
  const text = joinEditorSegments(
    splitEditorSegments(referenceInput).filter(
      (segment) => segment.kind === 'text' || segment.block.kind === 'table',
    ),
  )
  return [text, attachmentContent].filter(Boolean).join('\n\n')
}
