import { useEffect } from 'react'
import { subscribeTuitionChanged, subscribeAppHubStarted } from '@/services/realtime/appHubConnection'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { TuitionCheckout } from '../types/tuition.types'
import { tuitionApi } from '../api/tuition.api'

/** Every invoice the signed-in user may see: a teacher's classes, or a student's own invoices. */
export function useAccessibleTuitionInvoices() {
  const cache = useQueryClient()
  const query = useQuery({
    queryKey: ['tuition', 'all'],
    queryFn: () => tuitionApi.list(),
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
  })
  useEffect(() => {
    const refresh = () => { void cache.invalidateQueries({ queryKey: ['tuition', 'all'] }) }
    const unsubscribe = subscribeTuitionChanged(() => refresh())
    const unsubscribeStarted = subscribeAppHubStarted(refresh)
    return () => { unsubscribe(); unsubscribeStarted() }
  }, [cache])
  return query
}

export const useTeacherTuitionInvoices = useAccessibleTuitionInvoices

/** Report a transfer, confirm or reject it, or record cash; refreshes every tuition query. */
export function useTuitionAction() {
  const cache = useQueryClient()
  return useMutation({
    mutationFn: ({ invoiceId, action, checkout }: { checkout?: TuitionCheckout; invoiceId: string; action: 'report-transfer' | 'received' | 'not-received' | 'cash' }) => tuitionApi.action(invoiceId, action, checkout),
    onSettled: () => cache.invalidateQueries({ queryKey: ['tuition'] }),
  })
}

export function useTuition(classId: string | null) {
  const cache = useQueryClient()
  const query = useQuery({ queryKey: ['tuition', classId], queryFn: () => tuitionApi.list(classId!),
    enabled: Boolean(classId), refetchInterval: 5000, refetchOnWindowFocus: true })
  useEffect(() => {
    const refresh = () => { void cache.invalidateQueries({ queryKey: ["tuition", classId] }) }
    const unsubscribe = subscribeTuitionChanged(changed => { if (changed === classId) refresh() })
    const unsubscribeStarted = subscribeAppHubStarted(refresh)
    return () => { unsubscribe(); unsubscribeStarted() }
  }, [cache, classId])
  const action = useTuitionAction()
  const changeDueDate = useMutation({
    mutationFn: ({ invoiceId, dueDate }: { invoiceId: string; dueDate: string }) => tuitionApi.changeDueDate(invoiceId, dueDate),
    onSettled: () => cache.invalidateQueries({ queryKey: ['tuition'] }),
  })
  return { query, action, changeDueDate }
}
