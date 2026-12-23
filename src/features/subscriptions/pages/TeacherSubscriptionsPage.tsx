import { TeacherSubscriptionsScreen } from '../components/TeacherSubscriptionsScreen'
import { SubscriptionAccountPanel } from '../components/SubscriptionAccountPanel'
import { useTeacherSubscriptionsFlow } from '../hooks/useTeacherSubscriptionsFlow'
import '../subscriptions.css'

export default function TeacherSubscriptionsPage() {
  const flow = useTeacherSubscriptionsFlow()

  return (
    <TeacherSubscriptionsScreen
      plans={flow.plans}
      creditPack={flow.creditPack}
      canBuyCreditPack={flow.mine.data?.allowsAi === true}
      currentPlan={flow.mine.data?.planCode}
      currentPeriodEnd={flow.mine.data?.endsAt}
      loading={flow.loading}
      error={flow.error}
      busy={flow.busy}
      onReload={flow.reload}
      onConfirmRegistration={flow.confirmRegistration}
      account={<SubscriptionAccountPanel subscription={flow.mine.data} orders={flow.orders.data ?? []}
        page={flow.page} onPage={flow.setPage} busy={flow.busy || flow.orders.isFetching} returned={flow.returned}
        onRefresh={flow.refreshOrder} onCancel={flow.cancelOrder} onCheckout={flow.openCheckout} />}
      selectedPlan={flow.selectedPlan}
      onSelectPlan={flow.selectPlan}
      onCloseRegistration={flow.closeRegistration}
    />
  )
}
