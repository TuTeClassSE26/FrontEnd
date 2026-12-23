import { apiClient } from '@/services/api/apiClient'
import type { TuitionBank, TuitionCheckout, TuitionInvoice, TuitionSettingsInput, TuitionSettingsPreviewRow, TuitionDates, TuitionDatesInput, TuitionDatesSaveInput, TuitionDatesPreview } from '../types/tuition.types'

export const tuitionApi = {
  previewSettings: async (classId: string, input: TuitionSettingsInput) =>
    (await apiClient.post<TuitionSettingsPreviewRow[]>(`/api/tuition/classes/${classId}/preview-settings`, input)).data,
  dates: async (classId: string, studentId: string, invoiceId?: string | null) =>
    (await apiClient.get<TuitionDates>(`/api/tuition/classes/${classId}/students/${studentId}/dates`, {
      params: invoiceId ? { invoiceId } : undefined,
    })).data,
  previewDates: async (classId: string, studentId: string, input: TuitionDatesInput) =>
    (await apiClient.post<TuitionDatesPreview>(`/api/tuition/classes/${classId}/students/${studentId}/preview-dates`, input)).data,
  saveDates: async (classId: string, studentId: string, input: TuitionDatesSaveInput) =>
    (await apiClient.put<TuitionDatesPreview>(`/api/tuition/classes/${classId}/students/${studentId}/dates`, input)).data,
  banks: async () => (await apiClient.get<TuitionBank[]>('/api/tuition/banks')).data,
  list: async (classId?: string) => (await apiClient.get<TuitionInvoice[]>('/api/tuition', { params: classId ? { classId } : undefined })).data,
  checkout: async (invoiceId: string) => (await apiClient.get<TuitionCheckout>(`/api/tuition/${invoiceId}/checkout`)).data,
  action: async (invoiceId: string, action: 'report-transfer' | 'received' | 'not-received' | 'cash', checkout?: TuitionCheckout) => {
    await apiClient.post(`/api/tuition/${invoiceId}/${action}`, checkout ? { bankBin: checkout.bankBin, accountNumber: checkout.accountNumber, accountHolder: checkout.accountHolder } : undefined)
  },
  changeDueDate: async (invoiceId: string, dueDate: string) => {
    await apiClient.put(`/api/tuition/${invoiceId}/due-date`, { dueDate })
  },
}
