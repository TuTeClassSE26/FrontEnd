export type SubscriptionPlanCode = 'free' | 'monthly' | 'yearly' | 'credit-pack'

/** CreditPack is not a period: it adds AI credits to the plan the teacher is already on. */
export type ServicePlanCode = 'Free' | 'Monthly' | 'Yearly' | 'CreditPack'
export interface ServicePlan {
  code: ServicePlanCode
  name: string
  priceVnd: number
  durationMonths: number
  allowsAi: boolean
  isAvailable: boolean
  /** AI credits granted for each purchased period (absent on older API responses). */
  aiCreditQuota?: number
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

export interface AiCreditBalance {
  teacherSubscriptionId: string
  planCode: ServicePlanCode
  startsAt: string
  endsAt: string
  limit: number
  used: number
  reserved: number
  available: number
}

/** Backend feature keys that accept an AI credit estimate. */
export type AiCreditFeature =
  | 'AssignmentGenerate'
  | 'ExamImport'
  | 'QuestionEdit'
  | 'RubricBatchGenerate'
  | 'EssayGrading'

export interface AiCreditEstimate {
  feature: AiCreditFeature
  units: number
  estimatedCredits: number
  /** Credits left in the active period; null without an AI-enabled plan. */
  available: number | null
}
