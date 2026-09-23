import { useCallback, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import type { SessionStatus, SubmitReason, ViolationEnvelope, ViolationType } from '../../types/antiCheat.types'
import { reportStudentViolation } from '../../api/studentAttempts.api'
import { isViolationResponse } from '../../services/violationResponse'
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
  const localWarnings = useRef(new Map<string, string>())
  const incidents = useRef(new Map<string, { id: string; at: number }>())
  const blocked = useRef(new Map<string, string>())
  const [sendingCount, setSendingCount] = useState(0)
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
    if (terminal.current || blocked.current.has(envelope.idempotencyKey) || sending.current.has(envelope.idempotencyKey)) return
    const epoch = generation.current
    const key = envelope.idempotencyKey
    const timer = timers.current.get(key)
    if (timer) clearTimeout(timer)
    timers.current.delete(key)
    sending.current.add(key)
    setSendingCount(sending.current.size)
    try {
      const res = await reportStudentViolation(attemptId, envelope.body, key)
      if (!isViolationResponse(res)) throw new Error('INVALID_VIOLATION_RESPONSE')
      attemptViolationStorage.removeEnvelope(userId, attemptId, key)
      if (epoch !== generation.current || terminal.current) return
      retries.current.delete(key)
      setReportError(blocked.current.values().next().value ?? null)
      setViolationCount(prev => Math.max(prev, res.violationCount))
      if (res.sessionStatus === 'SUBMITTED' || res.sessionStatus === 'AUTO_SUBMITTED') {
        terminal.current = true
        setIsTerminalSession(true)
        setWarnings([])
        timers.current.forEach(clearTimeout)
        timers.current.clear()
        callback.current?.(res.sessionStatus, res.submitReason)
        return
      }
      const violationId = res.countedViolationId
      const localId = localWarnings.current.get(key)
      if (violationId && localId) {
        const alreadyShown = shown.current.has(violationId)
        shown.current.add(violationId)
        setWarnings(prev => alreadyShown ? prev.filter(id => id !== localId || id === violationId) : prev.map(id => id === localId ? violationId : id))
        for (const [requestKey, id] of localWarnings.current) {
          if (id === localId) localWarnings.current.set(requestKey, violationId)
        }
        for (const incident of incidents.current.values()) {
          if (incident.id === localId) incident.id = violationId
        }
      }

    } catch (error) {
      if (epoch !== generation.current || terminal.current) return
      const status = axios.isAxiosError(error) ? error.response?.status : undefined
      if (status && status >= 400 && status < 500 && status !== 408 && status !== 429) {
        blocked.current.set(key, `Không thể lưu vi phạm (HTTP ${status}). Cần kiểm tra phiên đăng nhập hoặc API.`)
        retries.current.delete(key)
        setReportError(blocked.current.get(key)!)
        return
      }
      setReportError(error instanceof Error && error.message === 'INVALID_VIOLATION_RESPONSE'
        ? 'Phản hồi lưu vi phạm không hợp lệ. Bài làm vẫn được tiếp tục; hệ thống sẽ thử đồng bộ lại.'
        : 'Chưa đồng bộ được báo cáo vi phạm. Hệ thống sẽ tự động thử lại, bạn vẫn có thể làm bài.')
      const count = retries.current.get(key) ?? 0
      retries.current.set(key, count + 1)
      timers.current.set(key, setTimeout(() => {
        if (epoch === generation.current && !terminal.current) void send(envelope)
      }, Math.min(30000, 1000 * 2 ** Math.min(count, 5))))
    } finally {
      if (epoch === generation.current) {
        sending.current.delete(key)
        setSendingCount(sending.current.size)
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
    localWarnings.current.clear()
    incidents.current.clear()
    blocked.current.clear()
    setSendingCount(0)
    sending.current.clear()
    retries.current.clear()
    if (attemptId && userId) {
      attemptViolationStorage.cleanupOtherUsers(userId)
      void retryPendingEnvelopes()
    }
    const onOnline = () => { void retryPendingEnvelopes() }
    window.addEventListener('online', onOnline)
    return () => {
      window.removeEventListener('online', onOnline)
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
    const previous = incidents.current.get(incidentId)
    const warningId = previous && Date.now() - previous.at < 2000 ? previous.id : 'local:' + envelope.idempotencyKey
    if (!previous || warningId !== previous.id) {
      incidents.current.set(incidentId, { id: warningId, at: Date.now() })
      setWarnings(current => [...current, warningId])
    }
    localWarnings.current.set(envelope.idempotencyKey, warningId)
    attemptViolationStorage.addEnvelope(userId, attemptId, envelope)
    setPendingCount(attemptViolationStorage.getEnvelopes(userId, attemptId).length)
    await sendEnvelope(envelope)
  }, [attemptId, userId, sendEnvelope])

  return { violationCount, warningIncidentId: warnings[0] ?? null,
    clearWarning: () => setWarnings(prev => prev.slice(1)), reportViolation,
    retryPendingEnvelopes: () => { blocked.current.clear(); return retryPendingEnvelopes() },
    pendingCount, sendingCount, isTerminalSession, reportError }
}
