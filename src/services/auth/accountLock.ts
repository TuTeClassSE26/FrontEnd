import axios from 'axios'
import { removeTokens } from './tokenStorage'

export const ACCOUNT_LOCKED_CODE = 'AccountLocked'
const NOTICE_KEY = 'tuteclass.account-locked-notice'
const DEFAULT_MESSAGE =
  'Tài khoản của bạn đã bị khóa bởi quản trị viên. Vui lòng liên hệ tuteclass.support@gmail.com để được hỗ trợ.'

/** True when the server rejected the request because an administrator locked the account. */
export function isAccountLockedError(error: unknown): boolean {
  return axios.isAxiosError(error)
    && error.response?.status === 401
    && (error.response.data as { code?: string } | undefined)?.code === ACCOUNT_LOCKED_CODE
}

export function accountLockedMessage(error: unknown): string {
  const title = axios.isAxiosError(error) ? (error.response?.data as { title?: string } | undefined)?.title : undefined
  return title || DEFAULT_MESSAGE
}

/**
 * Ends the session and sends the user to the login page with an explanation. The notice is kept in
 * sessionStorage so it survives the redirect and stays visible until the user dismisses it.
 */
export function endSessionForLockedAccount(message?: string): void {
  removeTokens()
  try {
    sessionStorage.setItem(NOTICE_KEY, message || DEFAULT_MESSAGE)
  } catch { /* storage unavailable: the login page falls back to no notice */ }
  if (window.location.pathname !== '/login') window.location.assign('/login')
  else window.dispatchEvent(new Event(NOTICE_KEY))
}

export function readAccountLockedNotice(): string | null {
  try { return sessionStorage.getItem(NOTICE_KEY) } catch { return null }
}

export function clearAccountLockedNotice(): void {
  try { sessionStorage.removeItem(NOTICE_KEY) } catch { /* ignore */ }
}

export const ACCOUNT_LOCKED_NOTICE_EVENT = NOTICE_KEY
