export interface AdminPagedResult<T> {
  items: T[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export interface AdminPageQuery {
  page: number
  pageSize: number
  search?: string
  status?: string
}

export interface AdminClassesQuery extends AdminPageQuery { year?: number; month?: number; subject?: string }

export interface AdminClassMonthStat { month: number; opened: number; completed: number; cancelled: number; activeAtEnd: number }
export interface AdminClassSubjectStat { subjectName: string; openedByMonth: number[]; total: number }
export interface AdminClassGradeStat { gradeLevel: string; count: number; studentCount: number }
export interface AdminClassStats {
  year: number
  availableYears: number[]
  months: AdminClassMonthStat[]
  previousYearMonths: AdminClassMonthStat[]
  subjects: AdminClassSubjectStat[]
  grades: AdminClassGradeStat[]
  averageStudentsPerClass: number
  teacherCount: number
}

export interface AdminRevenuePoint { month: string; revenueVnd: number; aiCostVnd: number }
export interface AdminUserGrowthPoint { month: string; teachers: number; students: number }

export interface AdminOverview {
  totalUsers: number
  totalTeachers: number
  totalStudents: number
  activeUsers: number
  totalClasses: number
  activeClasses: number
  totalRevenueVnd: number
  monthRevenueVnd: number
  totalAiRequests: number
  pendingSubjectRequests: number
  revenueChart: AdminRevenuePoint[]
  userGrowthChart: AdminUserGrowthPoint[]
  plans: AdminPlanSummary
  monthAiCostUsd: number
  monthAiCostVnd: number
  totalAiCostVnd: number
}

export interface AdminPlanSummary {
  free: number
  monthly: number
  yearly: number
  expiringSoon: number
  lowCredits: number
  monthlyCreditsGranted: number
  monthlyCreditsUsed: number
  yearlyCreditsGranted: number
  yearlyCreditsUsed: number
}

export type AdminUserStatus = 'Active' | 'Inactive' | 'Banned'

export interface AdminRoleStat {
  count: number
  newThisWeek: number
  trend: number[]
  recent: string[]
}

export interface AdminUserStats {
  teachers: AdminRoleStat
  students: AdminRoleStat
  unverified: number
  banned: number
}

export interface AdminUser {
  userId: string
  fullName: string
  email: string
  phone: string | null
  avatarUrl: string | null
  roleName: string
  status: AdminUserStatus
  emailVerified: boolean
  createdAt: string
  lastLoginAt: string | null
  /** Teachers only: 'Free' when no AI plan is running, otherwise 'Monthly' | 'Yearly'. */
  planCode?: string | null
  planEndsAt?: string | null
  aiCreditLimit?: number | null
  aiCreditsAvailable?: number | null
}

export interface AdminUserDetail extends AdminUser {
  totalClassesTaught: number | null
  totalClassesEnrolled: number | null
}

export type AdminPlanFilter = 'all' | 'Free' | 'Monthly' | 'Yearly' | 'ExpiringSoon' | 'LowCredits'

export interface AdminUsersQuery extends AdminPageQuery { role?: string; plan?: string }

export interface AdminRevenueReportRow {
  /** Monthly | Yearly | CreditPack | Other (AI cost outside a paid plan). */
  planCode: string
  paidOrders: number
  revenueVnd: number
  aiCostUsd: number
  aiCostVnd: number
  marginVnd: number
}

export interface AdminRevenueReport {
  month: string
  usdToVndRate: number
  rows: AdminRevenueReportRow[]
  totalRevenueVnd: number
  totalAiCostVnd: number
  totalMarginVnd: number
}

export type AdminCreatableRole = 'Teacher' | 'Student'

export interface AdminCreateUserValues {
  fullName: string
  email: string
  password: string
  role: AdminCreatableRole
  phone?: string
}

export type AdminClassStatus = 'Active' | 'Completed' | 'Cancelled'

export interface AdminClass {
  classId: string
  className: string
  gradeLevel: string
  teacherId: string
  teacherName: string
  teacherEmail: string
  subjectId: string | null
  subjectName: string | null
  feeAmount: number
  feeType: string
  status: AdminClassStatus
  studentCount: number
  createdAt: string
}

export type AdminSubjectStatus = 'Active' | 'Inactive'

export interface AdminSubject {
  subjectId: string
  subjectName: string
  normalizedName: string
  description: string | null
  status: AdminSubjectStatus
  classCount: number
  teacherCount: number
  createdAt: string
}

export interface SubjectFormValues {
  subjectName: string
  description?: string
  status: AdminSubjectStatus
}

export type SubjectRequestStatus = 'Pending' | 'Approved' | 'Rejected'

export interface AdminSubjectRequest {
  subjectRequestId: string
  requestedByTeacherId: string
  teacherName: string
  teacherEmail: string
  subjectName: string
  normalizedName: string
  description: string | null
  status: SubjectRequestStatus
  reviewedByAdminId: string | null
  adminName: string | null
  reviewedAt: string | null
  reviewNote: string | null
  approvedSubjectId: string | null
  createdAt: string
}

export interface AdminSubscriptionOrder {
  subscriptionOrderId: string
  teacherId: string
  teacherFullName: string
  teacherEmail: string
  planName: string
  planCode: string
  amountVnd: number
  durationMonths: number
  allowsAi: boolean
  status: string
  orderCode: number
  paidAt: string | null
  expiresAt: string
  createdAt: string
  reviewReason: string | null
  paidAmountVnd: number
}

export interface AdminAiRequest {
  aiRequestId: string
  userId: string
  userFullName: string
  userEmail: string
  featureType: string
  tokenUsed: number
  cost: number | null
  createdAt: string
}

export interface AdminAiCreditBalance {
  teacherSubscriptionId: string
  planCode: string
  startsAt: string
  endsAt: string
  limit: number
  used: number
  reserved: number
  available: number
}

export interface AdminServicePlan {
  code: string
  name: string
  priceVnd: number
  durationMonths: number
  allowsAi: boolean
  isAvailable: boolean
  aiCreditQuota: number
}
