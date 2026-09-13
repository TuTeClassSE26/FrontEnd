import { lazy } from 'react'

export { SubmissionAnnotationWorkspace } from './components/annotation/SubmissionAnnotationWorkspace'
export type { SubmissionAttachment } from './types/submissionAnnotation.types'
export const DocxSubmissionPreview = lazy(async () => {
  const module = await import('./components/docx-preview/DocxSubmissionPreview')
  return { default: module.DocxSubmissionPreview }
})
