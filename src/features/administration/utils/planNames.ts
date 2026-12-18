/** One display name per plan code, shared by every admin screen. */
export const PLAN_NAMES: Record<string, string> = {
  Free: 'Miễn phí',
  Monthly: 'Gói Tháng',
  Yearly: 'Gói Năm',
  CreditPack: 'Điểm AI mua thêm',
}

export const planName = (code: string, fallback = code) => PLAN_NAMES[code] ?? fallback
