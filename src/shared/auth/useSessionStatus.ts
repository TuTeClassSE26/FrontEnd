import { useEffect, useState } from 'react'
import { accessExpiresAt, ensureFreshTokens, RefreshRejectedError } from '@/services/auth/sessionRefresh'
import { AUTH_TOKENS_CHANGED_EVENT, getTokens } from '@/services/auth/tokenStorage'

type Status = 'authenticated' | 'unauthenticated' | 'refreshing' | 'retry'

function initialStatus(): Status {
  const tokens = getTokens()
  if (!tokens) return 'unauthenticated'
  return accessExpiresAt(tokens) > Date.now() ? 'authenticated' : 'refreshing'
}

export function useSessionStatus() {
  const [status, setStatus] = useState<Status>(initialStatus)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let disposed = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const clearTimer = () => { if (timer) clearTimeout(timer) }
    const check = async () => {
      clearTimer()
      const tokens = getTokens()
      if (!tokens) { setStatus('unauthenticated'); return }
      const remaining = accessExpiresAt(tokens) - Date.now()
      if (remaining > 60_000) {
        setStatus('authenticated')
        timer = setTimeout(() => { void check() }, Math.min(remaining - 60_000, 2_147_483_647))
        return
      }
      if (remaining <= 0) setStatus('refreshing')
      try {
        const renewed = await ensureFreshTokens()
        if (disposed) return
        if (!renewed) { setStatus('unauthenticated'); return }
        setStatus('authenticated')
        const delay = Math.max(5_000, accessExpiresAt(renewed) - Date.now() - 60_000)
        timer = setTimeout(() => { void check() }, Math.min(delay, 2_147_483_647))
      } catch (error) {
        if (disposed) return
        if (error instanceof RefreshRejectedError) { setStatus('unauthenticated'); return }
        setStatus(remaining > 0 ? 'authenticated' : 'retry')
        timer = setTimeout(() => { void check() }, 30_000)
      }
    }
    const onFocus = () => { void check() }
    const onVisibility = () => { if (document.visibilityState === 'visible') void check() }
    window.addEventListener(AUTH_TOKENS_CHANGED_EVENT, onFocus)
    window.addEventListener('storage', onFocus)
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)
    void check()
    return () => {
      disposed = true
      clearTimer()
      window.removeEventListener(AUTH_TOKENS_CHANGED_EVENT, onFocus)
      window.removeEventListener('storage', onFocus)
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [attempt])

  return { status, retry: () => setAttempt(value => value + 1) }
}
