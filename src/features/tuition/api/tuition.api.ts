import { apiClient } from '@/services/api/apiClient'
import type { TuitionBank, TuitionCheckout, TuitionInvoice, TuitionPeriodInput, TuitionPreview } from '../types/tuition.types'

export const tuitionApi = {
  banks: async () => (await apiClient.get<TuitionBank[]>('/api/tuition/banks')).data,
  list: async (classId: string) => (await apiClient.get<TuitionInvoice[]>('/api/tuition', { params: { classId } })).data,
  preview: async (classId: string, input: TuitionPeriodInput) => (await apiClient.post<TuitionPreview>(`/api/tuition/classes/${classId}/preview`, input)).data,
  close: async (classId: string, input: TuitionPeriodInput) => {
    try {
      return (await apiClient.post<{ created: number }>(`/api/tuition/classes/${classId}/close`, input)).data
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status
      if (status === 404) {
        try {
          return (await apiClient.post<{ created: number }>(`/api/tuition/classes/${classId}/periods/close`, input)).data
        } catch {
          try {
            return (await apiClient.post<{ created: number }>(`/api/tuition/close`, { classId, ...input })).data
          } catch {
            throw err
          }
        }
      }
      throw err
    }
  },
  checkout: async (invoiceId: string) => (await apiClient.get<TuitionCheckout>(`/api/tuition/${invoiceId}/checkout`)).data,
  action: async (invoiceId: string, action: 'report-transfer' | 'received' | 'not-received' | 'cash', checkout?: TuitionCheckout) => {
    await apiClient.post(`/api/tuition/${invoiceId}/${action}`, checkout ? { bankBin: checkout.bankBin, accountNumber: checkout.accountNumber, accountHolder: checkout.accountHolder } : undefined)
  },
}
