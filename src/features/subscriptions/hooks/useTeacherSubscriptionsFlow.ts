import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ROUTES } from '@/shared/constants/routes'
import { subscriptionsApi } from '../api/subscriptions.api'
import { mapSubscriptionPlan } from '../services/subscriptionMapper'
import type { ServicePlanCode, SubscriptionOrder, SubscriptionPlanView } from '../types/subscription.types'

export function useTeacherSubscriptionsFlow() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const client = useQueryClient()
  const [page, setPage] = useState(1)
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanView | null>(null)
  const [checkoutError, setCheckoutError] = useState<Error | null>(null)
  const request = useRef<{ code: ServicePlanCode; id: string } | null>(null)
  const returnedCode = useRef<string | null>(null)
  const plans = useQuery({ queryKey: ['subscriptions', 'plans'], queryFn: subscriptionsApi.plans })
  const mine = useQuery({ queryKey: ['subscriptions', 'me'], queryFn: subscriptionsApi.mine })
  const orders = useQuery({ queryKey: ['subscriptions', 'orders', page], queryFn: () => subscriptionsApi.orders(page),
    refetchInterval: (query) => query.state.data?.some(o => o.status === 'Creating' || o.status === 'Pending') ? 10000 : false })
  const invalidate = () => client.invalidateQueries({ queryKey: ['subscriptions'] })
  const action = useMutation({
    mutationFn: ({ id, cancel }: { id: string; cancel?: boolean }) => cancel ? subscriptionsApi.cancel(id) : subscriptionsApi.refresh(id),
    onSuccess: invalidate,
  })
  const create = useMutation({
    mutationFn: async (plan: SubscriptionPlanView) => {
      const latestOrders = await subscriptionsApi.orders(1)
      const pending = latestOrders.find(order => order.status === 'Pending' || order.status === 'Creating' || order.status === 'NeedsReview')
      if (pending?.status === 'Pending' && pending.planCode === plan.apiCode && pending.checkoutUrl && new Date(pending.expiresAt).getTime() > Date.now()) return pending
      if (pending && !(pending.status === 'Creating' && request.current?.code === plan.apiCode)) {
        throw new Error('Bạn có đơn chưa hoàn tất. Hãy kiểm tra hoặc hủy đơn trong Lịch sử thanh toán trước khi đăng ký gói mới.')
      }
      if (!request.current || request.current.code !== plan.apiCode) request.current = { code: plan.apiCode, id: crypto.randomUUID() }
      return subscriptionsApi.create(plan.apiCode, request.current.id)
    },
    onSuccess: async (order) => {
      request.current = null
      setSelectedPlan(null)
      setPage(1)
      await invalidate()
      openCheckout(order)
    },
    onError: () => { void invalidate() },
  })
  const returnCode = params.get('orderCode')
  useEffect(() => {
    const order = orders.data?.find(o => String(o.orderCode) === returnCode)
    if (order && returnCode && returnedCode.current !== returnCode) {
      returnedCode.current = returnCode
      action.mutate({ id: order.orderId })
    }
  }, [returnCode, orders.data, action.mutate])
  const paidIds = orders.data?.filter(o => o.status === 'Paid').map(o => o.orderId).join(',')
  useEffect(() => { void client.invalidateQueries({ queryKey: ['subscriptions', 'me'] }) }, [paidIds, client])

  function openCheckout(order: SubscriptionOrder) {
    setCheckoutError(null)
    if (order.status !== 'Pending') return
    try {
      const url = new URL(order.checkoutUrl ?? '')
      if (url.protocol !== 'https:' || url.hostname !== 'pay.payos.vn' || url.username || url.password) throw new Error('Invalid checkout URL')
      window.location.assign(url.href)
    } catch {
      setCheckoutError(new Error('Chưa mở được trang thanh toán. Vui lòng bấm Kiểm tra thanh toán rồi thử lại từ lịch sử đơn.'))
    }
  }

  function selectPlan(plan: SubscriptionPlanView) {
    if (plan.code === 'free') {
      navigate(ROUTES.teacherClasses)
      return
    }
    create.reset()
    setCheckoutError(null)
    setSelectedPlan(plan)
  }

  function closeRegistration() {
    if (!create.isPending) setSelectedPlan(null)
  }

  return {
    plans: (plans.data ?? []).filter(plan => plan.code !== 'CreditPack').map(mapSubscriptionPlan),
    creditPack: (plans.data ?? []).filter(plan => plan.code === 'CreditPack').map(mapSubscriptionPlan)[0],
    mine, orders, page, setPage,
    loading: plans.isPending || mine.isPending || orders.isPending,
    error: plans.error || mine.error || orders.error || create.error || action.error || checkoutError,
    reload: invalidate, selectedPlan, selectPlan, closeRegistration,
    confirmRegistration: () => { if (selectedPlan && !create.isPending) create.mutate(selectedPlan) },
    busy: create.isPending || action.isPending,
    refreshOrder: (id: string) => action.mutate({ id }),
    cancelOrder: (id: string) => action.mutate({ id, cancel: true }), openCheckout,
    returned: Boolean(returnCode),
  }
}
