import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { Alert, Button, Spin, message } from 'antd'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { studentAssignmentPath, studentAttemptResultPath } from '@/shared/constants/routes'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { studentAssignmentKeys } from '@/features/assignments'
import { getStudentAttempt, studentAttemptKeys, submitStudentAttempt } from '../../../api/studentAttempts.api'
import { mapAttemptAssignment, mapAttemptQuestions, mapStudentAttempt } from '../../../services/studentAttemptMapper'
import { useAttemptFlow } from '../../../hooks/student/useAttemptFlow'
import { useAutosaveAnswers } from '../../../hooks/student/useAutosaveAnswers'
import type { StudentAttempt } from '../../../types/attempt.types'
import { StudentAttemptScreen } from './StudentAttemptScreen'
import '../../../submissions.css'

export function StudentAttemptContainer() {
  const { attemptId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const classId = searchParams.get('classId') ?? ''
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: studentAttemptKeys.detail(attemptId),
    queryFn: () => getStudentAttempt(attemptId),
    enabled: Boolean(attemptId),
    retry: false,
  })
  const questions = useMemo(() => query.data ? mapAttemptQuestions(query.data) : [], [query.data])
  const assignment = useMemo(() => query.data ? mapAttemptAssignment(query.data, classId) : null, [classId, query.data])
  const [attempt, setAttempt] = useState<StudentAttempt | null>(null)
  const [submitOpen, setSubmitOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const submitStartedRef = useRef(false)
  const { status: autosaveStatus, queueSave, flush } = useAutosaveAnswers(attemptId)

  useEffect(() => {
    if (query.data) setAttempt(mapStudentAttempt(query.data, classId))
  }, [classId, query.data])

  const finish = useCallback(async () => {
    if (!attempt || attempt.status !== 'in_progress' || submitStartedRef.current) return
    submitStartedRef.current = true
    setSubmitting(true)
    try {
      await flush()
      const result = await submitStudentAttempt(attempt.attemptId)
      queryClient.setQueryData(studentAttemptKeys.result(attempt.attemptId), result)
      void queryClient.invalidateQueries({ queryKey: studentAssignmentKeys.all })
      void queryClient.invalidateQueries({ queryKey: studentAttemptKeys.detail(attempt.attemptId) })
      navigate(studentAttemptResultPath(attempt.attemptId, classId), { replace: true })
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        void queryClient.invalidateQueries({ queryKey: studentAssignmentKeys.all })
        navigate(studentAttemptResultPath(attempt.attemptId, classId), { replace: true })
        return
      }
      message.error(getApiErrorMessage(error, 'Không thể nộp bài. Vui lòng thử lại.'))
      submitStartedRef.current = false
      setSubmitting(false)
    }
  }, [attempt, classId, flush, navigate, queryClient])

  const handleExpired = useCallback(() => { void finish() }, [finish])
  const flow = useAttemptFlow(attempt, questions.length, handleExpired)

  if (query.isLoading) return <main className="student-attempt-error"><Spin size="large" /></main>
  if (query.isError || !assignment || !attempt || !attemptId) {
    return <main className="student-attempt-error"><Alert type="error" showIcon title="Không thể tải bài làm" description={getApiErrorMessage(query.error, 'Bài tập hoặc lượt làm không hợp lệ.')} action={<Button onClick={() => navigate(studentAssignmentPath(classId))}>Về danh sách</Button>} /></main>
  }
  if (attempt.status !== 'in_progress') {
    return <main className="student-attempt-error"><Alert type="info" showIcon title="Lượt làm đã kết thúc" action={<Button onClick={() => navigate(studentAttemptResultPath(attemptId, classId))}>Xem kết quả</Button>} /></main>
  }

  const update = (change: (current: StudentAttempt) => StudentAttempt) => setAttempt((current) => current ? change(current) : current)
  const goTo = (index: number) => { flow.goTo(index); update((current) => ({ ...current, currentQuestionIndex: index })) }
  const answer = (questionId: string, optionId: string) => update((current) => {
    const existing = current.answers.find((item) => item.questionId === questionId)
    const selectedOptionId = existing?.optionId === optionId ? null : optionId
    queueSave(questionId, { selectedOptionId, answerText: null })
    const answers = current.answers.filter((item) => item.questionId !== questionId)
    return selectedOptionId
      ? { ...current, answers: [...answers, { questionId, optionId: selectedOptionId, answerText: null, savedAt: new Date().toISOString() }] }
      : { ...current, answers }
  })
  const answerText = (questionId: string, value: string) => update((current) => {
    queueSave(questionId, { selectedOptionId: null, answerText: value })
    const answers = current.answers.filter((item) => item.questionId !== questionId)
    return {
      ...current,
      answers: [...answers, { questionId, optionId: null, answerText: value, savedAt: new Date().toISOString() }],
    }
  })
  const flag = (questionId: string) => update((current) => ({ ...current, flaggedQuestionIds: current.flaggedQuestionIds.includes(questionId) ? current.flaggedQuestionIds.filter((id) => id !== questionId) : [...current.flaggedQuestionIds, questionId] }))

  return <StudentAttemptScreen assignment={assignment} questions={questions} attempt={attempt} currentIndex={flow.currentIndex} remainingSeconds={flow.remainingSeconds} autosaveStatus={autosaveStatus} submitOpen={submitOpen} submitting={submitting} onGoTo={goTo} onPrevious={() => goTo(flow.currentIndex - 1)} onNext={() => goTo(flow.currentIndex + 1)} onAnswer={answer} onAnswerTextChange={answerText} onFlag={flag} onOpenSubmit={() => setSubmitOpen(true)} onCloseSubmit={() => setSubmitOpen(false)} onSubmit={() => void finish()} />
}
