import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'

/** Question / card text with Markdown + LaTeX, same renderer as assignments. */
export function LearningPathRichText({ text, className }: { text: string; className?: string }) {
  return <AssignmentRichContent content={text} className={['lp-live-rich', className].filter(Boolean).join(' ')} />
}
