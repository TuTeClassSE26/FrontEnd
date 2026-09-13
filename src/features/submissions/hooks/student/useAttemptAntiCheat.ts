import { useCallback, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import type { SessionStatus, SubmitReason, ViolationEnvelope, ViolationType } from '../../types/antiCheat.types'
import { reportStudentViolation } from '../../api/studentAttempts.api'
import { attemptViolationStorage } from '../../services/attemptViolationStorage'

export interface UseAttemptAntiCheatOptions {
  attemptId: string
  userId: string
  initialViolationCount?: number
  isTerminal?: boolean
  onTerminalSession?: (status: SessionStatus, reason: SubmitReason | null) => void
}

export function useAttemptAntiCheat({ attemptId, userId, initialViolationCount = 0,
  isTerminal = false, onTerminalSession }: UseAttemptAntiCheatOptions) {
  const [violationCount, setViolationCount] = useState(initialViolationCount)
  const [warnings, setWarnings] = useState<string[]>([])
  const [isTerminalSession, setIsTerminalSession] = useState(isTerminal)
  const [pendingCount, setPendingCount] = useState(0)
  const [reportError, setReportError] = useState<string | null>(null)
  const terminal = useRef(isTerminal)
  const callback = useRef(onTerminalSession)
  callback.current = onTerminalSession
  const generation = useRef(0)
  const shown = useRef(new Set<string>())
  const sending = useRef(new Set<string>())
  const retries = useRef(new Map<string, number>())
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  useEffect(() => {
    setViolationCount(curr => Math.max(curr, initialViolationCount))
  }, [initialViolationCount])

  useEffect(() => {
    if (!isTerminal) return
    terminal.current = true
    setIsTerminalSession(true)
    setWarnings([])
    timers.current.forEach(clearTimeout)
    timers.current.clear()
  }, [isTerminal])

  const sendEnvelope = useCallback(async function send(envelope: ViolationEnvelope) {
    if (terminal.current || sending.current.has(envelope.idempotencyKey)) return
    const epoch = generation.current
    const key = envelope.idempotencyKey
    const timer = timers.current.get(key)
    if (timer) clearTimeout(timer)
    timers.current.delete(key)
    sending.current.add(key)
    try {
      const res = await reportStudentViolation(attemptId, envelope.body, key)
      attemptViolationStorage.removeEnvelope(userId, attemptId, key)
      if (epoch !== generation.current || terminal.current) return
      retries.current.delete(key)
      setReportError(null)
      setViolationCount(prev => Math.max(prev, res.violationCount))
      if (res.sessionStatus !== 'ACTIVE') {
        terminal.current = true
        setIsTerminalSession(true)
        setWarnings([])
        timers.current.forEach(clearTimeout)
        timers.current.clear()
        callback.current?.(res.sessionStatus, res.submitReason)
        return
      }
      const violationId = res.countedViolationId
      if (res.action === 'WARNING' && res.counted && violationId && !shown.current.has(violationId)) {
        shown.current.add(violationId)
        setWarnings(prev => [...prev, violationId])
      }
    } catch (error) {
      if (epoch !== generation.current || terminal.current) return
      const status = axios.isAxiosError(error) ? error.response?.status : undefined
      if (status && status >= 400 && status < 500 && status !== 408 && status !== 429) {
        attemptViolationStorage.removeEnvelope(userId, attemptId, key)
        retries.current.delete(key)
        setReportError('Không thể ghi nhận báo cáo vi phạm. Vui lòng tải lại trạng thái bài làm.')
        return
      }
      setReportError('Chưa đồng bộ được báo cáo vi phạm. Hệ thống sẽ thử lại.')
      const count = retries.current.get(key) ?? 0
      if (count < 3) {
        retries.current.set(key, count + 1)
        timers.current.set(key, setTimeout(() => {
          if (epoch === generation.current && !terminal.current) void send(envelope)
        }, 1000 * 2 ** count))
      }
    } finally {
      if (epoch === generation.current) {
        sending.current.delete(key)
        setPendingCount(attemptViolationStorage.getEnvelopes(userId, attemptId).length)
      }
    }
  }, [attemptId, userId])

  const retryPendingEnvelopes = useCallback(async () => {
    if (terminal.current || !attemptId || !userId) return
    const pending = attemptViolationStorage.getEnvelopes(userId, attemptId)
    setPendingCount(pending.length)
    await Promise.all(pending.map(sendEnvelope))
  }, [attemptId, userId, sendEnvelope])

  useEffect(() => {
    generation.current += 1
    terminal.current = isTerminal
    setIsTerminalSession(isTerminal)
    setViolationCount(initialViolationCount)
    setWarnings([])
    setReportError(null)
    shown.current.clear()
    sending.current.clear()
    retries.current.clear()
    if (attemptId && userId) {
      attemptViolationStorage.cleanupOtherUsers(userId)
      void retryPendingEnvelopes()
    }
    return () => {
      generation.current += 1
      timers.current.forEach(clearTimeout)
      timers.current.clear()
    }
    // A new attempt creates a new lifecycle; count/status updates are handled above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId, userId, retryPendingEnvelopes])

  const reportViolation = useCallback(async (type: ViolationType, incidentId: string) => {
    if (type === 'COPY_ATTEMPT' || type === 'PASTE_ATTEMPT') return
    if (terminal.current || !attemptId || !userId) return
    const envelope: ViolationEnvelope = {
      version: 1, userId, attemptId, idempotencyKey: crypto.randomUUID(),
      body: { type, incidentId, clientOccurredAt: new Date().toISOString() },
      createdAt: new Date().toISOString(),
    }
    attemptViolationStorage.addEnvelope(userId, attemptId, envelope)
    setPendingCount(attemptViolationStorage.getEnvelopes(userId, attemptId).length)
    await sendEnvelope(envelope)
  }, [attemptId, userId, sendEnvelope])

  return { violationCount, warningIncidentId: warnings[0] ?? null,
    clearWarning: () => setWarnings(prev => prev.slice(1)), reportViolation,
    retryPendingEnvelopes, pendingCount, isTerminalSession, reportError }
}
