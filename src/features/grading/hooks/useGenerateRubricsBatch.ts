import { useMutation } from '@tanstack/react-query'
import { generateRubricsBatchApi } from '../api/essayGrading.api'

export function useGenerateRubricsBatch() {
  return useMutation({ mutationFn: generateRubricsBatchApi })
}
