import { apiClient } from '@/services/api/apiClient'
import type {
  AdminClassesQuery, AdminClassStats, AdminAiCreditBalance, AdminAiRequest, AdminRevenueReport, AdminClass, AdminCreateUserValues, AdminServicePlan, AdminClassStatus, AdminOverview, AdminPagedResult, AdminPageQuery,
  AdminSubject, AdminSubjectRequest, AdminSubscriptionOrder, AdminUser, AdminUserDetail,
  AdminUserStats, AdminUserStatus, AdminUsersQuery, SubjectFormValues,
} from '../types/admin.types'

const clean = (params: object) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== 'all'))

export const adminApi = {
  overview: async () => (await apiClient.get<AdminOverview>('/api/admin/overview')).data,
  revenueReport: async (month?: string) =>
    (await apiClient.get<AdminRevenueReport>('/api/admin/revenue-report', { params: clean({ month }) })).data,

  users: async (q: AdminUsersQuery) =>
    (await apiClient.get<AdminPagedResult<AdminUser>>('/api/admin/users', { params: clean(q) })).data,
  userStats: async (role?: string) =>
    (await apiClient.get<AdminUserStats>('/api/admin/users/stats', { params: clean({ role }) })).data,
  userDetail: async (id: string) => (await apiClient.get<AdminUserDetail>(`/api/admin/users/${id}`)).data,
  updateUserStatus: async (id: string, status: AdminUserStatus) =>
    (await apiClient.put(`/api/admin/users/${id}/status`, { status })).data,
  sendPasswordReset: async (id: string) =>
    (await apiClient.post<{ success: boolean; expiresInMinutes: number; message: string }>(`/api/admin/users/${id}/send-password-reset`)).data,
  createUser: async (v: AdminCreateUserValues) => (await apiClient.post<AdminUser>('/api/admin/users', v)).data,

  classes: async (q: AdminClassesQuery) =>
    (await apiClient.get<AdminPagedResult<AdminClass>>('/api/admin/classes', { params: clean(q) })).data,
  classStats: async (year?: number) =>
    (await apiClient.get<AdminClassStats>('/api/admin/classes/stats', { params: clean({ year }) })).data,
  updateClassStatus: async (id: string, status: AdminClassStatus, reason?: string) =>
    (await apiClient.put(`/api/admin/classes/${id}/status`, { status, reason })).data,

  subjects: async (q: AdminPageQuery) =>
    (await apiClient.get<AdminPagedResult<AdminSubject>>('/api/subjects', { params: clean(q) })).data,
  createSubject: async (v: SubjectFormValues) => (await apiClient.post<AdminSubject>('/api/subjects', v)).data,
  updateSubject: async (id: string, v: SubjectFormValues) =>
    (await apiClient.put<AdminSubject>(`/api/subjects/${id}`, v)).data,
  deleteSubject: async (id: string) => { await apiClient.delete(`/api/subjects/${id}`) },
  subjectRequests: async (q: Pick<AdminPageQuery, 'page' | 'pageSize' | 'status'>) =>
    (await apiClient.get<AdminPagedResult<AdminSubjectRequest>>('/api/subjects/requests', { params: clean(q) })).data,
  approveSubjectRequest: async (id: string) => (await apiClient.post(`/api/subjects/requests/${id}/approve`)).data,
  rejectSubjectRequest: async (id: string, reviewNote?: string) =>
    (await apiClient.post(`/api/subjects/requests/${id}/reject`, { reviewNote })).data,

  subscriptions: async (q: AdminPageQuery) =>
    (await apiClient.get<AdminPagedResult<AdminSubscriptionOrder>>('/api/admin/subscriptions', { params: clean(q) })).data,
  approveSubscription: async (id: string) => (await apiClient.post(`/api/admin/subscriptions/${id}/approve`)).data,
  rejectSubscription: async (id: string) => (await apiClient.post(`/api/admin/subscriptions/${id}/reject`)).data,
  /** 204 (no active AI period) comes back as an empty body. */
  teacherCredits: async (userId: string) =>
    (await apiClient.get<AdminAiCreditBalance | ''>(`/api/admin/users/${userId}/ai-credits`)).data || null,
  setTeacherCredits: async (userId: string, limit: number) =>
    (await apiClient.put<AdminAiCreditBalance>(`/api/admin/users/${userId}/ai-credits`, { limit })).data,
  plans: async () => (await apiClient.get<AdminServicePlan[]>('/api/subscriptions/plans')).data,
  updatePlan: async (code: string, v: { priceVnd: number; isAvailable: boolean; aiCreditQuota: number }) =>
    (await apiClient.put<AdminServicePlan>(`/api/subscriptions/admin/plans/${code}`, v)).data,
  aiRequests: async (q: Pick<AdminPageQuery, 'page' | 'pageSize' | 'search'>) =>
    (await apiClient.get<AdminPagedResult<AdminAiRequest>>('/api/admin/ai-requests', { params: clean(q) })).data,
}
