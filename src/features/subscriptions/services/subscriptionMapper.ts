import type { ServicePlan, SubscriptionPlanView } from '../types/subscription.types'

export function mapSubscriptionPlan(plan: ServicePlan): SubscriptionPlanView {
  if (plan.code === 'CreditPack') {
    const credits = (plan.aiCreditQuota ?? 0).toLocaleString('vi-VN')
    return {
      code: 'credit-pack',
      apiCode: plan.code,
      name: 'Điểm AI mua thêm',
      subtitle: 'Hết điểm giữa chu kỳ? Mua thêm, không cần đổi gói.',
      price: `${plan.priceVnd.toLocaleString('vi-VN')}đ`,
      period: '',
      isAvailable: plan.isAvailable && plan.priceVnd > 0,
      features: [`${credits} điểm AI cộng vào gói đang dùng`, 'Dùng được đến hết thời hạn gói hiện tại'],
    }
  }
  return {
    code: plan.code === 'Free' ? 'free' : plan.code === 'Monthly' ? 'monthly' : 'yearly',
    apiCode: plan.code,
    name: plan.code === 'Free' ? plan.name : `Gói ${plan.name}`,
    subtitle: plan.code === 'Free' ? 'Dành cho giáo viên mới bắt đầu' : plan.code === 'Monthly' ? 'Linh hoạt, phù hợp nhu cầu' : 'Đồng hành giảng dạy lâu dài',
    price: !plan.isAvailable && plan.code !== 'Free' ? 'Chưa mở bán' : `${plan.priceVnd.toLocaleString('vi-VN')}đ`,
    period: plan.code === 'Free' || !plan.isAvailable ? '' : `/${plan.durationMonths === 12 ? 'năm' : plan.durationMonths === 1 ? 'tháng' : `${plan.durationMonths} tháng`}`,
    isAvailable: plan.isAvailable && (plan.code === 'Free' || plan.priceVnd > 0),
    features: ['Tạo và quản lý lớp học', 'Giao bài tập và tổ chức kiểm tra', 'Quản lý tài liệu giảng dạy', ...(plan.allowsAi ? [plan.aiCreditQuota ? `${plan.aiCreditQuota.toLocaleString('vi-VN')} điểm AI cho cả chu kỳ gói` : 'Sử dụng các tính năng AI'] : [])],
  }
}
