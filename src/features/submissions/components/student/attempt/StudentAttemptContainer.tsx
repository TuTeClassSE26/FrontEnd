import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Button, Spin } from 'antd'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { studentAssignmentPath, studentAttemptResultPath } from '@/shared/constants/routes'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { getCurrentUserId } from '@/shared/auth/authClaims'
import { getStudentAttempt } from '../../../api/studentAttempts.api'
import { studentAttemptKeys } from '../../../hooks/submissionQueryKeys'
import { mapAttemptAssignment, mapAttemptQuestions, mapStudentAttempt } from '../../../services/studentAttemptMapper'
import { useAttemptFlow } from '../../../hooks/student/useAttemptFlow'
import { useAttemptAnswers } from '../../../hooks/student/useAttemptAnswers'
import { useAutosaveAnswers } from '../../../hooks/student/useAutosaveAnswers'
import { useSubmitAttempt } from '../../../hooks/student/useSubmitAttempt'
import { useAttemptAntiCheat } from '../../../hooks/student/useAttemptAntiCheat'
import { useAttemptBrowserEvents } from '../../../hooks/student/useAttemptBrowserEvents'
import type { StudentAttempt } from '../../../types/attempt.types'
import { StudentAttemptScreen } from './StudentAttemptScreen'
import '../../../submissions.css'

export function StudentAttemptContainer() {
  const { attemptId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const classId = searchParams.get('classId') ?? ''
  const navigate = useNavigate()
  const userId = getCurrentUserId()

  const query = useQuery({
    queryKey: studentAttemptKeys.detail(attemptId),
    queryFn: () => getStudentAttempt(attemptId),
    enabled: Boolean(attemptId),
    retry: false,
    refetchOnWindowFocus: true,
  })

  const questions = useMemo(() => (query.data ? mapAttemptQuestions(query.data) : []), [query.data])
  const assignment = useMemo(() => (query.data ? mapAttemptAssignment(query.data, classId) : null), [classId, query.data])

  const initialAttempt = useMemo(() => (query.data ? mapStudentAttempt(query.data, classId) : null), [classId, query.data])

  const [attempt, setAttempt] = useState<StudentAttempt | null>(initialAttempt)
  const answersHook = useAttemptAnswers(initialAttempt?.answers ?? [])

  useEffect(() => {
    if (initialAttempt) {
      setAttempt((prev) => {
        if (!prev) return initialAttempt
        return {
          ...initialAttempt,
          currentQuestionIndex: prev.currentQuestionIndex,
          flaggedQuestionIds: prev.flaggedQuestionIds,
        }
      })
      answersHook.hydrate(initialAttempt.answers)
    }
  }, [initialAttempt])

  const autosave = useAutosaveAnswers(attemptId, {
    onAcknowledge: (questionId, revision) => {
      answersHook.acknowledge(questionId, revision)
    },
  })

  useEffect(() => {
    if (attempt && attempt.status !== 'in_progress') autosave.stop()
  }, [attempt?.status, autosave.stop])

  const handleTerminalSession = useCallback(
    (status: string, reason: string | null) => {
      autosave.stop()
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {})
      }
      setAttempt((prev) => (prev ? { ...prev, sessionStatus: status as any, submitReason: reason as any } : prev))
      navigate(studentAttemptResultPath(attemptId, classId), { replace: true })
    },
    [attemptId, autosave, classId, navigate],
  )

  const submitHook = useSubmitAttempt({
    attemptId,
    classId,
    flushAnswers: autosave.flush,
    onTerminalConfirmed: () => autosave.stop(),
  })

  const antiCheat = useAttemptAntiCheat({
    attemptId,
    userId,
    initialViolationCount: query.data?.violationCount ?? 0,
    isTerminal: Boolean(
      attempt &&
        (attempt.status !== 'in_progress' ||
          attempt.sessionStatus === 'SUBMITTED' ||
          attempt.sessionStatus === 'AUTO_SUBMITTED'),
    ),
    onTerminalSession: handleTerminalSession,
  })

  const isProtectionActive = Boolean(
    attempt &&
      attempt.status === 'in_progress' &&
      attempt.sessionStatus === 'ACTIVE' &&
      !antiCheat.isTerminalSession,
  )

  const browserEvents = useAttemptBrowserEvents({
    enabled: isProtectionActive,
    onViolationSignal: (type, incidentId) => {
      void antiCheat.reportViolation(type, incidentId)
    },
  })

  const handleExpired = useCallback(() => {
    void submitHook.submit(true)
  }, [submitHook])

  const flow = useAttemptFlow(attempt, questions.length, handleExpired)

  if (query.isLoading) {
    return (
      <main className="student-attempt-error">
        <Spin size="large" />
      </main>
    )
  }

  if (query.isError || !assignment || !attempt || !attemptId) {
    return (
      <main className="student-attempt-error">
        <Alert
          type="error"
          showIcon
          title="Không thể tải bài làm"
          description={getApiErrorMessage(query.error, 'Bài tập hoặc lượt làm không hợp lệ.')}
          action={<Button onClick={() => navigate(studentAssignmentPath(classId))}>Về danh sách</Button>}
        />
      </main>
    )
  }

  if (
    attempt.status !== 'in_progress' ||
    attempt.sessionStatus === 'SUBMITTED' ||
    attempt.sessionStatus === 'AUTO_SUBMITTED'
  ) {
    return (
      <main className="student-attempt-error">
        <Alert
          type="info"
          showIcon
          title="Lượt làm đã kết thúc"
          action={
            <Button onClick={() => navigate(studentAttemptResultPath(attemptId, classId))}>Xem kết quả</Button>
          }
        />
      </main>
    )
  }

  const currentAnswersList = answersHook.getAnswersList()
  const currentAttemptWithAnswers: StudentAttempt = {
    ...attempt,
    violationCount: antiCheat.violationCount,
    answers: currentAnswersList,
  }

  const goTo = (index: number) => {
    flow.goTo(index)
    setAttempt((curr) => (curr ? { ...curr, currentQuestionIndex: index } : curr))
  }

  const handleAnswerMCQ = (questionId: string, optionId: string) => {
    const existing = currentAnswersList.find((item) => item.questionId === questionId)
    const selectedOptionId = existing?.optionId === optionId ? null : optionId
    const rev = answersHook.setAnswer(questionId, selectedOptionId, null)
    autosave.queueSave(questionId, { selectedOptionId, answerText: null }, rev, false)
  }

  const handleAnswerTextChange = (questionId: string, text: string) => {
    const rev = answersHook.setAnswer(questionId, null, text)
    autosave.queueSave(questionId, { selectedOptionId: null, answerText: text }, rev, true)
  }

  const handleFlag = (questionId: string) => {
    setAttempt((curr) =>
      curr
        ? {
            ...curr,
            flaggedQuestionIds: curr.flaggedQuestionIds.includes(questionId)
              ? curr.flaggedQuestionIds.filter((id) => id !== questionId)
              : [...curr.flaggedQuestionIds, questionId],
          }
        : curr,
    )
  }

  return (
    <StudentAttemptScreen
      assignment={assignment}
      questions={questions}
      attempt={currentAttemptWithAnswers}
      currentIndex={flow.currentIndex}
      remainingSeconds={flow.remainingSeconds}
      autosaveStatus={autosave.status}
      submitOpen={submitHook.submitOpen}
      submitting={submitHook.submitting}
      violationCount={antiCheat.violationCount}
      reportError={antiCheat.reportError}
      warningOpen={Boolean(antiCheat.warningIncidentId)}
      isFullscreen={browserEvents.isFullscreen}
      fullscreenSupported={browserEvents.fullscreenSupported}
      pendingViolationCount={antiCheat.pendingCount}
      readOnly={submitHook.submitting || antiCheat.isTerminalSession}
      onConfirmWarning={() => {
        antiCheat.clearWarning()
        void browserEvents.enterFullscreen()
      }}
      onEnterFullscreen={() => void browserEvents.enterFullscreen()}
      onRetryPendingViolations={() => void antiCheat.retryPendingEnvelopes()}
      onGoTo={goTo}
      onPrevious={() => goTo(flow.currentIndex - 1)}
      onNext={() => goTo(flow.currentIndex + 1)}
      onAnswer={handleAnswerMCQ}
      onAnswerTextChange={handleAnswerTextChange}
      onFlag={handleFlag}
      onOpenSubmit={submitHook.openSubmitModal}
      onCloseSubmit={submitHook.closeSubmitModal}
      onSubmit={() => void submitHook.submit()}
    />
  )
}
