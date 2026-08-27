import { useCallback, useMemo, useState } from 'react'
import { Alert, Button } from 'antd'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { assignmentMockGroups } from '@/mocks/assignments/assignments.mock-data'
import { getMockAssignmentQuestions } from '@/mocks/assignments/assignmentQuestions.mock-data'
import { studentAssignmentPath } from '@/shared/constants/routes'
import { ensureMockAttempt, writeMockAttempt } from '../../../services/mockAttemptStorage'
import { useAttemptFlow } from '../../../hooks/student/useAttemptFlow'
import { useAutosaveAnswers } from '../../../hooks/student/useAutosaveAnswers'
import type { StudentAttempt } from '../../../types/attempt.types'
import { StudentAttemptScreen } from './StudentAttemptScreen'
import '../../../submissions.css'

export function StudentAttemptContainer() {
  const { assignmentId = '', attemptId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const assignmentTemplate = assignmentMockGroups.flat().find((item) => item.assignmentId === assignmentId)
  const classId = searchParams.get('classId') ?? assignmentTemplate?.classId ?? ''
  const assignment = assignmentTemplate ? { ...assignmentTemplate, classId } : null
  const questions = useMemo(() => getMockAssignmentQuestions(assignmentId), [assignmentId])
  const [attempt, setAttempt] = useState<StudentAttempt | null>(() => assignment ? ensureMockAttempt({ attemptId, assignmentId, classId, durationMinutes: assignment.durationMinutes }) : null)
  const [submitOpen, setSubmitOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const finish = useCallback((reason: 'student' | 'time_expired') => {
    setAttempt((current) => {
      if (!current || current.status !== 'in_progress') return current
      const completed = { ...current, status: reason === 'time_expired' ? 'expired' as const : 'submitted' as const, submittedAt: new Date().toISOString() }
      writeMockAttempt(completed)
      return completed
    })
    setSubmitting(true)
    window.setTimeout(() => {
      const listPath = studentAssignmentPath(classId)
      navigate(`${listPath}${listPath.includes('?') ? '&' : '?'}submitted=1`, { replace: true })
    }, 350)
  }, [classId, navigate])
  const handleExpired = useCallback(() => finish('time_expired'), [finish])

  const flow = useAttemptFlow(attempt, questions.length, handleExpired)
  const autosaveStatus = useAutosaveAnswers(attempt)

  if (!assignment || !attempt || !attemptId) return <main className="student-attempt-error"><Alert type="error" showIcon title="Không tìm thấy bài làm" description="Bài tập hoặc lượt làm không hợp lệ." action={<Button onClick={() => navigate(studentAssignmentPath(classId))}>Về danh sách</Button>} /></main>

  const update = (change: (current: StudentAttempt) => StudentAttempt) => setAttempt((current) => current ? change(current) : current)
  const goTo = (index: number) => { flow.goTo(index); update((current) => ({ ...current, currentQuestionIndex: index })) }
  const answer = (questionId: string, optionId: string) => update((current) => {
    const existing = current.answers.find((item) => item.questionId === questionId)
    if (existing?.optionId === optionId) {
      return { ...current, answers: current.answers.filter((item) => item.questionId !== questionId) }
    }
    return { ...current, answers: [...current.answers.filter((item) => item.questionId !== questionId), { questionId, optionId, savedAt: new Date().toISOString() }] }
  })
  const flag = (questionId: string) => update((current) => ({ ...current, flaggedQuestionIds: current.flaggedQuestionIds.includes(questionId) ? current.flaggedQuestionIds.filter((id) => id !== questionId) : [...current.flaggedQuestionIds, questionId] }))
  return <StudentAttemptScreen assignment={assignment} questions={questions} attempt={attempt} currentIndex={flow.currentIndex} remainingSeconds={flow.remainingSeconds} autosaveStatus={autosaveStatus} submitOpen={submitOpen} submitting={submitting} onGoTo={goTo} onPrevious={() => goTo(flow.currentIndex - 1)} onNext={() => goTo(flow.currentIndex + 1)} onAnswer={answer} onFlag={flag} onOpenSubmit={() => setSubmitOpen(true)} onCloseSubmit={() => setSubmitOpen(false)} onSubmit={() => finish('student')} />
}
