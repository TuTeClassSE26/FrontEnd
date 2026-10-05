import { afterEach, describe, expect, it, vi } from 'vitest'
import { startRegradePolling } from '@/features/grading/services/regradePolling'

afterEach(() => { vi.useRealTimers() })

describe('regrade polling lifecycle', () => {
  it.each(['COMPLETED', 'FAILED'])('reconciles durable data before reporting %s and stops', async status => {
    vi.useFakeTimers()
    const calls: string[] = []
    const getStatus = vi.fn(async () => ({ status }))
    const stop = startRegradePolling({ getStatus, reconcile: async () => { calls.push('refetch') }, onState: state => { calls.push(state) } })
    await vi.advanceTimersByTimeAsync(30_000)
    expect(calls).toEqual(['refetch', status.toLowerCase()])
    expect(getStatus).toHaveBeenCalledTimes(1)
    stop()
  })

  it('refreshes repeatedly after polling 404 without inventing a terminal result', async () => {
    vi.useFakeTimers()
    const getStatus = vi.fn().mockRejectedValue({ response: { status: 404 } })
    const reconcile = vi.fn(async () => undefined)
    const onState = vi.fn()
    const stop = startRegradePolling({ getStatus, reconcile, onState })
    await vi.advanceTimersByTimeAsync(150_000)
    expect(getStatus).toHaveBeenCalledTimes(1)
    expect(reconcile).toHaveBeenCalledTimes(5)
    expect(onState).toHaveBeenLastCalledWith('unknown')
    expect(onState).not.toHaveBeenCalledWith('completed')
    expect(onState).not.toHaveBeenCalledWith('failed')
    stop()
  })

  it('never overlaps slow requests and ignores their results after disposal', async () => {
    vi.useFakeTimers()
    let resolve!: (result: { status: string }) => void
    const getStatus = vi.fn(() => new Promise<{ status: string }>(done => { resolve = done }))
    const reconcile = vi.fn(async () => undefined)
    const onState = vi.fn()
    const stop = startRegradePolling({ getStatus, reconcile, onState })
    await vi.advanceTimersByTimeAsync(30_000)
    expect(getStatus).toHaveBeenCalledTimes(1)
    stop()
    resolve({ status: 'COMPLETED' })
    await vi.advanceTimersByTimeAsync(30_000)
    expect(reconcile).not.toHaveBeenCalled()
    expect(onState).not.toHaveBeenCalled()
  })

  it('backs off transient failures and handles authorization failures explicitly', async () => {
    vi.useFakeTimers()
    const getStatus = vi.fn().mockRejectedValueOnce({ response: { status: 503 } }).mockRejectedValue({ response: { status: 403 } })
    const onState = vi.fn()
    const stop = startRegradePolling({ getStatus, reconcile: vi.fn(), onState })
    await vi.advanceTimersByTimeAsync(3000)
    expect(onState).toHaveBeenLastCalledWith('retrying')
    await vi.advanceTimersByTimeAsync(3000)
    expect(onState).toHaveBeenLastCalledWith('unauthorized')
    await vi.advanceTimersByTimeAsync(60_000)
    expect(getStatus).toHaveBeenCalledTimes(2)
    stop()
  })
})
