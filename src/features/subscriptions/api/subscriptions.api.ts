import { apiClient } from '@/services/api/apiClient'
import type { MySubscription, ServicePlan, ServicePlanCode, SubscriptionOrder } from '../types/subscription.types'

export const subscriptionsApi = {
  plans: async () => (await apiClient.get<ServicePlan[]>('/api/subscriptions/plans')).data,
  mine: async () => (await apiClient.get<MySubscription>('/api/subscriptions/me')).data,
  orders: async (page: number) => (await apiClient.get<SubscriptionOrder[]>('/api/subscriptions/orders', { params: { page, pageSize: 20 } })).data,
  create: async (planCode: ServicePlanCode, requestId: string) =>
    (await apiClient.post<SubscriptionOrder>('/api/subscriptions/orders', { planCode, requestId })).data,
  refresh: async (id: string) => (await apiClient.post<SubscriptionOrder>(`/api/subscriptions/orders/${id}/refresh`)).data,
  cancel: async (id: string) => (await apiClient.post<SubscriptionOrder>(`/api/subscriptions/orders/${id}/cancel`)).data,
}
