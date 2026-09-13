import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AttemptViolationStorage } from '@/features/submissions/services/attemptViolationStorage'
import type { ViolationEnvelope } from '@/features/submissions/types/antiCheat.types'

describe('AttemptViolationStorage', () => {
  it('preserves pending events when storage writes fail but reads return null', () => {
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota') })
    try {
      const pending = new AttemptViolationStorage()
      pending.addEnvelope('u', 'a', {
        version: 1, userId: 'u', attemptId: 'a', idempotencyKey: 'key',
        body: { type: 'TAB_SWITCH', incidentId: 'incident' }, createdAt: new Date().toISOString(),
      })
      expect(pending.getEnvelopes('u', 'a')).toHaveLength(1)
      pending.removeEnvelope('u', 'a', 'key')
      expect(pending.getEnvelopes('u', 'a')).toEqual([])
    } finally { write.mockRestore() }
  })
  let storage: AttemptViolationStorage

  beforeEach(() => {
    sessionStorage.clear()
    storage = new AttemptViolationStorage()
  })

  it('stores and retrieves valid envelopes for a specific user and attempt', () => {
    const envelope: ViolationEnvelope = {
      version: 1,
      userId: 'user-1',
      attemptId: 'att-1',
      idempotencyKey: 'key-1',
      body: { type: 'TAB_SWITCH', incidentId: 'inc-1' },
      createdAt: new Date().toISOString(),
    }

    storage.addEnvelope('user-1', 'att-1', envelope)
    const retrieved = storage.getEnvelopes('user-1', 'att-1')

    expect(retrieved).toHaveLength(1)
    expect(retrieved[0].idempotencyKey).toBe('key-1')
  })

  it('filters out invalid or mismatched envelopes', () => {
    const envelopeOtherUser: ViolationEnvelope = {
      version: 1,
      userId: 'user-2',
      attemptId: 'att-1',
      idempotencyKey: 'key-2',
      body: { type: 'TAB_SWITCH', incidentId: 'inc-2' },
      createdAt: new Date().toISOString(),
    }

    storage.addEnvelope('user-2', 'att-1', envelopeOtherUser)
    expect(storage.getEnvelopes('user-1', 'att-1')).toHaveLength(0)
  })

  it('removes specific envelope by idempotencyKey', () => {
    const envelope: ViolationEnvelope = {
      version: 1,
      userId: 'user-1',
      attemptId: 'att-1',
      idempotencyKey: 'key-1',
      body: { type: 'TAB_SWITCH', incidentId: 'inc-1' },
      createdAt: new Date().toISOString(),
    }

    storage.addEnvelope('user-1', 'att-1', envelope)
    storage.removeEnvelope('user-1', 'att-1', 'key-1')

    expect(storage.getEnvelopes('user-1', 'att-1')).toHaveLength(0)
  })

  it('cleans up other users envelopes', () => {
    storage.addEnvelope('user-1', 'att-1', {
      version: 1,
      userId: 'user-1',
      attemptId: 'att-1',
      idempotencyKey: 'key-1',
      body: { type: 'TAB_SWITCH', incidentId: 'inc-1' },
      createdAt: new Date().toISOString(),
    })
    storage.addEnvelope('user-2', 'att-2', {
      version: 1,
      userId: 'user-2',
      attemptId: 'att-2',
      idempotencyKey: 'key-2',
      body: { type: 'TAB_SWITCH', incidentId: 'inc-2' },
      createdAt: new Date().toISOString(),
    })

    storage.cleanupOtherUsers('user-1')

    expect(storage.getEnvelopes('user-1', 'att-1')).toHaveLength(1)
    expect(storage.getEnvelopes('user-2', 'att-2')).toHaveLength(0)
  })
})
