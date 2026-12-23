import { useStemVisualReview } from '../../../hooks/teacher/useStemVisualReview'
import { StemVisualReviewPanel } from './StemVisualReviewPanel'
import type { ReactNode } from 'react'

export function StemVisualReviewContainer({ jobId, questionId, revision, dirty = false, mode = 'edit', hasExistingImage = false,
  autoGenerate = false, onAutoGenerateHandled, onConvertToText, onAskAi, pendingFigureUrl, children }: {
  jobId: string; questionId: string; revision?: number; dirty?: boolean
  mode?: 'edit' | 'preview'
  hasExistingImage?: boolean
  /** Start figure generation once the saved question is loaded (AI edit asked for a figure). */
  autoGenerate?: boolean
  onAutoGenerateHandled?: () => void
  onConvertToText?: (text: string) => void
  onAskAi?: (prompt: string) => void
  /** Figure an applied AI proposal already drew, shown until the saved question has its own. */
  pendingFigureUrl?: string | null
  children?: (parts: { toolbar: ReactNode; content: ReactNode }) => ReactNode
}) {
  const { query, mutation } = useStemVisualReview(jobId, questionId, revision, dirty)
  if (!query.isEnabled) return children ? <>{children({ toolbar: null, content: null })}</> : null
  return <StemVisualReviewPanel
    mode={mode}
    children={children}
    hasExistingImage={hasExistingImage}
    revision={revision}
    autoGenerate={autoGenerate}
    onAutoGenerateHandled={onAutoGenerateHandled}
    onConvertToText={onConvertToText}
    onAskAi={onAskAi}
    pendingFigureUrl={pendingFigureUrl}
    review={query.data}
    loading={query.isPending}
    loadError={query.isError}
    refreshing={query.isFetching}
    dirty={dirty}
    action={mutation.mutate}
    actionPending={mutation.isPending}
    pendingAction={mutation.variables?.action}
    actionError={mutation.error}
    refresh={() => { void query.refetch() }}
  />
}
