interface RegradePollingOptions {
  getStatus: () => Promise<{ status: string }>
  reconcile: (isActive: () => boolean) => Promise<void>
  onState: (state: 'retrying' | 'completed' | 'failed' | 'unknown' | 'unauthorized') => void
}

export function startRegradePolling({ getStatus, reconcile, onState }: RegradePollingOptions) {
  let active = true
  let timer: ReturnType<typeof setTimeout> | undefined
  let retries = 0
  let refreshes = 0
  let durableOnly = false
  let terminal: 'completed' | 'failed' | undefined
  const deadline = Date.now() + 5 * 60_000
  const isActive = () => active
  const schedule = (delay: number) => { if (active) timer = setTimeout(() => { void poll() }, delay) }
  const poll = async () => {
    if (!active) return
    try {
      if (!durableOnly && !terminal) {
        const result = await getStatus()
        if (!active) return
        const status = result.status.toUpperCase()
        if (status === 'COMPLETED') terminal = 'completed'
        if (status === 'FAILED') terminal = 'failed'
        if (!terminal && Date.now() < deadline) {
          retries = 0
          schedule(3000)
          return
        }
        durableOnly = !terminal
      }
      await reconcile(isActive)
      if (!active) return
      if (terminal) {
        onState(terminal)
        active = false
        return
      }
      // Lost process-memory status cannot prove completion. Refresh durable
      // results a bounded number of times before offering manual retry.
      refreshes += 1
      if (refreshes >= 5) {
        onState('unknown')
        active = false
      } else {
        onState('retrying')
        schedule(Math.min(3000 * 2 ** refreshes, 30_000))
      }
    } catch (error: unknown) {
      if (!active) return
      const status = httpStatusOf(error)
      if (status === 401 || status === 403) {
        onState('unauthorized')
        active = false
        return
      }
      if (status === 404 && !terminal) durableOnly = true
      retries += 1
      if (retries >= 5 || Date.now() >= deadline) {
        onState('unknown')
        active = false
      } else {
        onState('retrying')
        schedule(Math.min(3000 * 2 ** (retries - 1), 30_000))
      }
    }
  }
  schedule(3000)
  return () => {
    active = false
    if (timer) clearTimeout(timer)
  }
}

function httpStatusOf(error: unknown): number | undefined {
  const status = (error as { response?: { status?: unknown } } | null)?.response?.status
  return typeof status === 'number' ? status : undefined
}
