import type { ViolationEnvelope } from '../types/antiCheat.types'

const CURRENT_STORAGE_VERSION = 1
const STORAGE_PREFIX = 'anticheat_envelopes_'

export class AttemptViolationStorage {
  private memoryFallback = new Map<string, ViolationEnvelope[]>()
  private failedWrites = new Set<string>()

  private buildKey(userId: string, attemptId: string): string {
    return `${STORAGE_PREFIX}${userId}_${attemptId}`
  }

  public getEnvelopes(userId: string, attemptId: string): ViolationEnvelope[] {
    const key = this.buildKey(userId, attemptId)
    if (this.failedWrites.has(key)) return [...(this.memoryFallback.get(key) ?? [])]

    try {
      if (typeof sessionStorage !== 'undefined') {
        const raw = sessionStorage.getItem(key)
        if (!raw) return []
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) return []

        return parsed.filter((item): item is ViolationEnvelope => this.isValidEnvelope(item, userId, attemptId))
      }
    } catch {
      // Fallback if sessionStorage fails
    }

    return (this.memoryFallback.get(key) ?? []).filter((item) =>
      this.isValidEnvelope(item, userId, attemptId),
    )
  }

  public saveEnvelopes(userId: string, attemptId: string, envelopes: ViolationEnvelope[]): void {
    const key = this.buildKey(userId, attemptId)
    const valid = envelopes.filter((item) => this.isValidEnvelope(item, userId, attemptId))

    this.memoryFallback.set(key, valid)

    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(key, JSON.stringify(valid))
        this.failedWrites.delete(key)
      }
    } catch {
      this.failedWrites.add(key)
      // QuotaExceededError or sessionStorage unavailable
    }
  }

  public addEnvelope(userId: string, attemptId: string, envelope: ViolationEnvelope): void {
    const current = this.getEnvelopes(userId, attemptId)
    const existingIndex = current.findIndex((e) => e.idempotencyKey === envelope.idempotencyKey)

    if (existingIndex >= 0) {
      current[existingIndex] = envelope
    } else {
      current.push(envelope)
    }

    this.saveEnvelopes(userId, attemptId, current)
  }

  public removeEnvelope(userId: string, attemptId: string, idempotencyKey: string): void {
    const current = this.getEnvelopes(userId, attemptId)
    const updated = current.filter((e) => e.idempotencyKey !== idempotencyKey)
    this.saveEnvelopes(userId, attemptId, updated)
  }

  public clearEnvelopes(userId: string, attemptId: string): void {
    const key = this.buildKey(userId, attemptId)
    this.memoryFallback.delete(key)
    this.failedWrites.delete(key)

    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(key)
      }
    } catch {
      // Ignore
    }
  }

  public cleanupOtherUsers(currentUserId: string): void {
    for (const key of this.memoryFallback.keys()) {
      if (!key.startsWith(`${STORAGE_PREFIX}${currentUserId}_`)) {
        this.memoryFallback.delete(key)
        this.failedWrites.delete(key)
      }
    }
    try {
      if (typeof sessionStorage !== 'undefined') {
        const keysToRemove: string[] = []
        for (let i = 0; i < sessionStorage.length; i++) {
          const k = sessionStorage.key(i)
          if (k && k.startsWith(STORAGE_PREFIX) && !k.startsWith(`${STORAGE_PREFIX}${currentUserId}_`)) {
            keysToRemove.push(k)
          }
        }
        for (const k of keysToRemove) {
          sessionStorage.removeItem(k)
        }
      }
    } catch {
      // Ignore
    }
  }

  private isValidEnvelope(value: unknown, userId: string, attemptId: string): value is ViolationEnvelope {
    const item = value as Partial<ViolationEnvelope> | null
    if (!item || typeof item !== 'object') return false
    if (item.version !== CURRENT_STORAGE_VERSION) return false
    if (item.userId !== userId || item.attemptId !== attemptId) return false
    if (typeof item.idempotencyKey !== 'string' || !item.idempotencyKey) return false
    if (!item.body || typeof item.body !== 'object') return false
    if (typeof item.body.type !== 'string' || typeof item.body.incidentId !== 'string') return false
    return true
  }
}

export const attemptViolationStorage = new AttemptViolationStorage()
