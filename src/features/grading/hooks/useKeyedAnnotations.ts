import { usePersistedAnnotations } from './usePersistedAnnotations'
import type { AnnotationContext } from '../types/submissionAnnotation.types'

export const DOCX_BLOCKS_LAYER = 'blocks'

export function imageLayerKey(sha256: string) {
  return `img:${sha256}`
}

export function useKeyedAnnotations(context: Omit<AnnotationContext, 'pageIndex' | 'layerKey'>, keys: string[]) {
  return usePersistedAnnotations(context, keys)
}
