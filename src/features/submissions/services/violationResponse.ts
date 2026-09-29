import type { ViolationResponse } from '../types/antiCheat.types'

export function isViolationResponse(value: unknown): value is ViolationResponse {
  if (!value || typeof value !== 'object') return false
  const response = value as Partial<ViolationResponse>
  return Number.isInteger(response.violationCount) && response.violationCount! >= 0
    && ['ACTIVE', 'SUBMITTED', 'AUTO_SUBMITTED'].includes(response.sessionStatus ?? '')
    && ['WARNING', 'IGNORED', 'SUBMITTED', 'AUTO_SUBMITTED'].includes(response.action ?? '')
    && typeof response.counted === 'boolean'
    && (response.countedViolationId === null || typeof response.countedViolationId === 'string')
    && (!response.counted || Boolean(response.countedViolationId))
    && (response.submitReason === null || ['STUDENT_SUBMIT', 'TIME_EXPIRED', 'ANTI_CHEAT_VIOLATION'].includes(response.submitReason ?? ''))
}
