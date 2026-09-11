import { useCallback, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import type { SessionStatus, SubmitReason, ViolationEnvelope, ViolationType } from '../../types/antiCheat.types'
import { reportStudentViolation } from '../../api/studentAttempts.api'
import { attemptViolationStorage } from '../../services/attemptViolationStorage'

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export interface UseAttemptAntiCheatOptions {
  attemptId: string
  userId: string
  initialViolationCount?: number
  isTerminal?: boolean
  onTerminalSession?: (status: SessionStatus, reason: SubmitReason | null) => void
}

export function useAttemptAntiCheat({
  attemptId,
  userId,
  initialViolationCount = 0,
  isTerminal = false,
  onTerminalSession,
}: UseAttemptAntiCheatOptions) {
  const [violationCount, setViolationCount] = useState(initialViolationCount)
  const [warningIncidentId, setWarningIncidentId] = useState<string | null>(null)
  const [isTerminalSession, setIsTerminalSession] = useState(isTerminal)
  const [pendingCount, setPendingCount] = useState(0)

  const shownIncidentsRef = useRef(new Set<string>())
  const retriesRef = useRef(new Map<string, number>())
  const activeSendingRef = useRef(new Set<string>())

  // Keep violation count synced from props if higher
  useEffect(() => {
    setViolationCount((curr) => Math.max(curr, initialViolationCount))
  }, [initialViolationCount])

  useEffect(() => {
    setIsTerminalSession(isTerminal)
  }, [isTerminal])

  // Process envelope payload execution
  const sendEnvelope = useCallback(
    async (envelope: ViolationEnvelope) => {
      if (isTerminalSession || activeSendingRef.current.has(envelope.idempotencyKey)) return
      activeSendingRef.current.add(envelope.idempotencyKey)

      try {
        const res = await reportStudentViolation(
          attemptId,
          envelope.body,
          envelope.idempotencyKey,
        )

        // Success: cleanup storage
        attemptViolationStorage.removeEnvelope(userId, attemptId, envelope.idempotencyKey)
        activeSendingRef.current.delete(envelope.idempotencyKey)
        retriesRef.current.delete(envelope.idempotencyKey)

        setViolationCount((prev) => Math.max(prev, res.violationCount))

        if (res.action === 'AUTO_SUBMITTED' || res.sessionStatus !== 'ACTIVE') {
          setIsTerminalSession(true)
          setWarningIncidentId(null)
          onTerminalSession?.(res.sessionStatus, res.submitReason)
          return
        }

        if (res.action === 'WARNING') {
          if (!shownIncidentsRef.current.has(envelope.body.incidentId)) {
            shownIncidentsRef.current.add(envelope.body.incidentId)
            setWarningIncidentId(envelope.body.incidentId)
          }
        }
      } catch (err) {
        activeSendingRef.current.delete(envelope.idempotencyKey)

        if (axios.isAxiosError(err)) {
          const status = err.response?.status
          // Non-retryable HTTP errors: 400, 403, 404, 409
          if (status === 400 || status === 403 || status === 404) {
            attemptViolationStorage.removeEnvelope(userId, attemptId, envelope.idempotencyKey)
            retriesRef.current.delete(envelope.idempotencyKey)
            return
          }
        }

        // Retryable errors: network or 5xx
        const currentRetry = retriesRef.current.get(envelope.idempotencyKey) ?? 0
        if (currentRetry < 3) {
          retriesRef.current.set(envelope.idempotencyKey, currentRetry + 1)
          const backoffMs = Math.pow(2, currentRetry) * 1000 // 1s, 2s, 4s
          window.setTimeout(() => {
            void sendEnvelope(envelope)
          }, backoffMs)
        }
      } finally {
        const pending = attemptViolationStorage.getEnvelopes(userId, attemptId)
        setPendingCount(pending.length)
      }
    },
    [attemptId, isTerminalSession, onTerminalSession, userId],
  )

  const reportViolation = useCallback(
    async (type: ViolationType, incidentId: string) => {
      if (isTerminalSession || !attemptId || !userId) return

      const envelope: ViolationEnvelope = {
        version: 1,
        userId,
        attemptId,
        idempotencyKey: generateUUID(),
        body: {
          type,
          incidentId,
          clientOccurredAt: new Date().toISOString(),
        },
        createdAt: new Date().toISOString(),
      }

      attemptViolationStorage.addEnvelope(userId, attemptId, envelope)
      setPendingCount(attemptViolationStorage.getEnvelopes(userId, attemptId).length)

      await sendEnvelope(envelope)
    },
    [attemptId, isTerminalSession, sendEnvelope, userId],
  )

  const retryPendingEnvelopes = useCallback(async () => {
    if (isTerminalSession || !attemptId || !userId) return
    const pending = attemptViolationStorage.getEnvelopes(userId, attemptId)
    setPendingCount(pending.length)

    for (const env of pending) {
      void sendEnvelope(env)
    }
  }, [attemptId, isTerminalSession, sendEnvelope, userId])

  // Process any pending envelopes stored from reload upon initial mount
  useEffect(() => {
    if (attemptId && userId) {
      attemptViolationStorage.cleanupOtherUsers(userId)
      void retryPendingEnvelopes()
    }
  }, [attemptId, retryPendingEnvelopes, userId])

  return {
    violationCount,
    warningIncidentId,
    clearWarning: () => setWarningIncidentId(null),
    reportViolation,
    retryPendingEnvelopes,
    pendingCount,
    isTerminalSession,
  }
}
