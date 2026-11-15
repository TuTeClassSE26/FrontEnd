export type SubscriptionPlanCode = 'free' | 'monthly' | 'yearly'

export type ServicePlanCode = 'Free' | 'Monthly' | 'Yearly'
export interface ServicePlan {
  code: ServicePlanCode
  name: string
  priceVnd: number
  durationMonths: number
  allowsAi: boolean
  isAvailable: boolean
}
export interface MySubscription {
  planCode: ServicePlanCode
  allowsAi: boolean
  endsAt: string | null
  scheduled: { planCode: ServicePlanCode; startsAt: string; endsAt: string }[]
}
export interface SubscriptionOrder {
  orderId: string
  orderCode: number
  planCode: ServicePlanCode
  amountVnd: number
  status: 'Creating' | 'Pending' | 'Paid' | 'Cancelled' | 'Expired' | 'NeedsReview' | 'Rejected'
  checkoutUrl: string | null
  createdAt: string
  expiresAt: string
  paidAt: string | null
  subscriptionStartsAt?: string | null
  subscriptionEndsAt?: string | null
}

export interface SubscriptionPlanView {
  code: SubscriptionPlanCode
  apiCode: ServicePlanCode
  isAvailable: boolean
  name: string
  subtitle: string
  price: string
  period: string
  features: readonly string[]
}
