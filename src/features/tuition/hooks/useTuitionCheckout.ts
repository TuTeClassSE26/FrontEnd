import { useMutation } from '@tanstack/react-query'
import { tuitionApi } from '../api/tuition.api'
import type { TuitionCheckout } from '../types/tuition.types'

export function useTuitionCheckout(callbacks: { onSuccess: (result: TuitionCheckout) => void; onError: (error: unknown) => void | Promise<void> }) {
  return useMutation({ mutationFn: tuitionApi.checkout, ...callbacks })
}
