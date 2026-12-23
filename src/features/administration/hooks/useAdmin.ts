import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { adminApi } from '../api/admin.api'
import type { AdminClassesQuery, AdminPageQuery, AdminUsersQuery } from '../types/admin.types'

export const adminKeys = {
  all: ['admin'] as const,
  overview: () => [...adminKeys.all, 'overview'] as const,
  revenueReport: (month?: string) => [...adminKeys.all, 'revenue-report', month ?? 'current'] as const,
  users: (q: AdminUsersQuery) => [...adminKeys.all, 'users', q] as const,
  userStats: (role?: string) => [...adminKeys.all, 'user-stats', role ?? 'all'] as const,
  userDetail: (id: string | null) => [...adminKeys.all, 'user', id] as const,
  classes: (q: AdminClassesQuery) => [...adminKeys.all, 'classes', q] as const,
  classStats: (year?: number) => [...adminKeys.all, 'class-stats', year ?? 'current'] as const,
  subjects: (q: AdminPageQuery) => [...adminKeys.all, 'subjects', q] as const,
  subjectRequests: (q: object) => [...adminKeys.all, 'subject-requests', q] as const,
  subscriptions: (q: AdminPageQuery) => [...adminKeys.all, 'subscriptions', q] as const,
  aiRequests: (q: object) => [...adminKeys.all, 'ai-requests', q] as const,
  teacherCredits: (userId: string) => [...adminKeys.all, 'teacher-credits', userId] as const,
  plans: () => [...adminKeys.all, 'plans'] as const,
}

const keep = { placeholderData: keepPreviousData }

export const useAdminOverview = () => useQuery({ queryKey: adminKeys.overview(), queryFn: adminApi.overview })
export const useAdminRevenueReport = (month?: string) =>
  useQuery({ queryKey: adminKeys.revenueReport(month), queryFn: () => adminApi.revenueReport(month), ...keep })
export const useAdminUsers = (q: AdminUsersQuery) => useQuery({ queryKey: adminKeys.users(q), queryFn: () => adminApi.users(q), ...keep })
export const useAdminUserStats = (role?: string) =>
  useQuery({ queryKey: adminKeys.userStats(role), queryFn: () => adminApi.userStats(role), ...keep })
export const useAdminUserDetail = (id: string | null) =>
  useQuery({ queryKey: adminKeys.userDetail(id), queryFn: () => adminApi.userDetail(id as string), enabled: !!id })
export const useAdminClasses = (q: AdminClassesQuery) => useQuery({ queryKey: adminKeys.classes(q), queryFn: () => adminApi.classes(q), ...keep })
export const useAdminClassStats = (year?: number) =>
  useQuery({ queryKey: adminKeys.classStats(year), queryFn: () => adminApi.classStats(year), ...keep })
export const useAdminSubjects = (q: AdminPageQuery) => useQuery({ queryKey: adminKeys.subjects(q), queryFn: () => adminApi.subjects(q), ...keep })
export const useAdminSubjectRequests = (q: Pick<AdminPageQuery, 'page' | 'pageSize' | 'status'>) =>
  useQuery({ queryKey: adminKeys.subjectRequests(q), queryFn: () => adminApi.subjectRequests(q), ...keep })
export const useAdminSubscriptions = (q: AdminPageQuery) => useQuery({ queryKey: adminKeys.subscriptions(q), queryFn: () => adminApi.subscriptions(q), ...keep })
export const useAdminAiRequests = (q: Pick<AdminPageQuery, 'page' | 'pageSize' | 'search'>) =>
  useQuery({ queryKey: adminKeys.aiRequests(q), queryFn: () => adminApi.aiRequests(q), ...keep })

export const useAdminTeacherCredits = (userId: string) =>
  useQuery({ queryKey: adminKeys.teacherCredits(userId), queryFn: () => adminApi.teacherCredits(userId) })
export const useAdminPlans = () => useQuery({ queryKey: adminKeys.plans(), queryFn: adminApi.plans })

/** Mutation that invalidates every admin query on success (lists, overview counters, details). */
export function useAdminMutation<TVars, TData = unknown>(fn: (vars: TVars) => Promise<TData>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.all }),
  })
}
