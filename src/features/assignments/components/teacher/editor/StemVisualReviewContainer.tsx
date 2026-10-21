import { useStemVisualReview } from '../../../hooks/teacher/useStemVisualReview'
import { StemVisualReviewPanel } from './StemVisualReviewPanel'
import type { ReactNode } from 'react'

export function StemVisualReviewContainer({ jobId, questionId, revision, dirty = false, mode = 'edit', hasExistingImage = false, children }: {
  jobId: string; questionId: string; revision?: number; dirty?: boolean
  mode?: 'edit' | 'preview'
  hasExistingImage?: boolean
  children?: (parts: { toolbar: ReactNode; content: ReactNode }) => ReactNode
}) {
  const { query, mutation } = useStemVisualReview(jobId, questionId, revision, dirty)
  if (!query.isEnabled) return children ? <>{children({ toolbar: null, content: null })}</> : null
  return <StemVisualReviewPanel
    mode={mode}
    children={children}
    hasExistingImage={hasExistingImage}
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
