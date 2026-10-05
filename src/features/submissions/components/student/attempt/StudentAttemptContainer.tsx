import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { getCurrentUserId } from '@/shared/auth/authClaims'
import { studentAssignmentPath, studentAttemptResultPath } from '@/shared/constants/routes'
import { Alert, Button, message, Modal, Spin } from 'antd'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAttemptAnswers } from '../../../hooks/student/useAttemptAnswers'
import { useAttemptAntiCheat } from '../../../hooks/student/useAttemptAntiCheat'
import { useAttemptBrowserEvents } from '../../../hooks/student/useAttemptBrowserEvents'
import { useAttemptFlow } from '../../../hooks/student/useAttemptFlow'
import { useAutosaveAnswers } from '../../../hooks/student/useAutosaveAnswers'
import { useEssayAttachmentOperations } from '../../../hooks/student/useEssayAttachmentOperations'
import { useStudentAttempt } from '../../../hooks/student/useStudentAttempt'
import { useSubmitAttempt } from '../../../hooks/student/useSubmitAttempt'
import { mapAttemptAssignment, mapAttemptQuestions, mapStudentAttempt } from '../../../services/studentAttemptMapper'
import '../../../submissions.css'
import type { SessionStatus, SubmitReason } from '../../../types/antiCheat.types'
import type { StudentAttempt } from '../../../types/attempt.types'
import type { StudentAnswerAttachmentResponse } from '../../../types/studentAttemptApi.types'
import { StudentAttemptScreen } from './StudentAttemptScreen'

export function StudentAttemptContainer() {
  const { attemptId='' }=useParams()
  const [searchParams]=useSearchParams()
  const classId=searchParams.get('classId')??''
  const navigate=useNavigate()
  const userId=getCurrentUserId()

  const answersHook=useAttemptAnswers([])
  const query=useStudentAttempt(attemptId, answersHook.captureHydrationVersion)

  const questions=useMemo(() => (query.data? mapAttemptQuestions(query.data):[]), [query.data])
  const assignment=useMemo(() => (query.data? mapAttemptAssignment(query.data, classId):null), [classId, query.data])

  const initialAttempt=useMemo(() => (query.data? mapStudentAttempt(query.data, classId):null), [classId, query.data])

  const [attempt, setAttempt]=useState<StudentAttempt|null>(initialAttempt)
  const [filesByQuestionId, setFilesByQuestionId]=useState<Record<string, StudentAnswerAttachmentResponse[]>>({})
  const [uploadingQuestionId, setUploadingQuestionId]=useState<string|null>(null)
  const attachmentOperations=useEssayAttachmentOperations(attemptId)


  useEffect(() => {
    if(initialAttempt) {
      setAttempt((prev) => {
        if(!prev) return initialAttempt
        return {
          ...initialAttempt,
          currentQuestionIndex: prev.currentQuestionIndex,
          flaggedQuestionIds: prev.flaggedQuestionIds,
        }
      })
      answersHook.hydrate(initialAttempt.answers, query.data?.hydrationVersion??0)
      setFilesByQuestionId((current) => {
        const next={ ...current }
        for(const answer of initialAttempt.answers) {
          if(answer.attachments?.length&&!next[answer.questionId]) {
            next[answer.questionId]=answer.attachments
          }
        }
        return next
      })
    }
  }, [initialAttempt])

  const autosave=useAutosaveAnswers(attemptId, {
    onAcknowledge: (questionId, revision) => {
      answersHook.acknowledge(questionId, revision)
    },
  })

  useEffect(() => {
    if(attempt&&attempt.status!=='in_progress') autosave.stop()
  }, [attempt?.status, autosave.stop])

  const handleTerminalSession=useCallback(
    (status: SessionStatus, reason: SubmitReason|null) => {
      autosave.stop()
      if(typeof document!=='undefined'&&document.fullscreenElement) {
        void document.exitFullscreen().catch(() => { })
      }
      setAttempt((prev) => (prev? { ...prev, sessionStatus: status, submitReason: reason }:prev))
      navigate(studentAttemptResultPath(attemptId, classId), { replace: true })
    },
    [attemptId, autosave, classId, navigate],
  )

  const submitHook=useSubmitAttempt({
    attemptId,
    classId,
    flushAnswers: async () => {
      // Upload/OCR/delete requests must settle before submitting durable answers.
      await attachmentOperations.waitForPending()
      await autosave.flush()
    },
    onTerminalConfirmed: () => autosave.stop(),
  })

  const antiCheat=useAttemptAntiCheat({
    attemptId,
    userId,
    initialViolationCount: query.data?.violationCount??0,
    isTerminal: Boolean(
      attempt&&
      (attempt.status!=='in_progress'||
        attempt.sessionStatus==='SUBMITTED'||
        attempt.sessionStatus==='AUTO_SUBMITTED'),
    ),
    onTerminalSession: handleTerminalSession,
  })

  const isProtectionActive=Boolean(
    attempt&&
    attempt.status==='in_progress'&&
    attempt.sessionStatus==='ACTIVE'&&
    !antiCheat.isTerminalSession,
  )

  const browserEvents=useAttemptBrowserEvents({
    enabled: isProtectionActive,
    sessionKey: attemptId,
    onViolationSignal: (type, incidentId) => {
      void antiCheat.reportViolation(type, incidentId)
    },
  })

  const handleExpired=useCallback(() => {
    void submitHook.submit(true)
  }, [submitHook])

  const flow=useAttemptFlow(attempt, questions.length, handleExpired)

  if(query.isLoading) {
    return (
      <main className="student-attempt-error">
        <Spin size="large" />
      </main>
    )
  }

  if(query.isError||!assignment||!attempt||!attemptId) {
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

  if(
    attempt.status!=='in_progress'||
    attempt.sessionStatus==='SUBMITTED'||
    attempt.sessionStatus==='AUTO_SUBMITTED'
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

  const currentAnswersList=answersHook.getAnswersList().map((answer) => ({
    ...answer,
    attachments: filesByQuestionId[answer.questionId]??answer.attachments,
  }))
  const fileOnlyAnswers=Object.entries(filesByQuestionId)
    .filter(([questionId, files]) => files.length>0&&!currentAnswersList.some((answer) => answer.questionId===questionId))
    .map(([questionId, attachments]) => ({
      questionId,
      optionId: null,
      answerText: null,
      savedAt: new Date().toISOString(),
      attachments,
    }))
  const answersWithFiles=[...currentAnswersList, ...fileOnlyAnswers]
  const currentAttemptWithAnswers: StudentAttempt={
    ...attempt,
    violationCount: antiCheat.violationCount,
    answers: answersWithFiles,
  }
  const currentQuestionId=questions[flow.currentIndex]?.questionId

  const goTo=(index: number) => {
    flow.goTo(index)
    setAttempt((curr) => (curr? { ...curr, currentQuestionIndex: index }:curr))
  }

  const handleAnswerMCQ=(questionId: string, optionId: string) => {
    const existing=currentAnswersList.find((item) => item.questionId===questionId)
    const selectedOptionId=existing?.optionId===optionId? null:optionId
    const rev=answersHook.setAnswer(questionId, selectedOptionId, null)
    autosave.queueSave(questionId, { selectedOptionId, answerText: null }, rev, false)
  }

  const handleAnswerTextChange=(questionId: string, text: string) => {
    const rev=answersHook.setAnswer(questionId, null, text)
    autosave.queueSave(questionId, { selectedOptionId: null, answerText: text }, rev, true)
  }

  const handleFlag=(questionId: string) => {
    setAttempt((curr) =>
      curr
        ? {
          ...curr,
          flaggedQuestionIds: curr.flaggedQuestionIds.includes(questionId)
            ? curr.flaggedQuestionIds.filter((id) => id!==questionId)
            :[...curr.flaggedQuestionIds, questionId],
        }
        :curr,
    )
  }

  const handleUploadEssayFile=async (questionId: string, file: File) => {
    setUploadingQuestionId(questionId)
    try {
      const uploaded=await attachmentOperations.upload(questionId, file)
      setFilesByQuestionId((current) => ({
        ...current,
        [questionId]: [...(current[questionId]??[]), uploaded],
      }))
      void message.success('Đã lưu tệp bài làm. Bạn vẫn cần nộp bài khi hoàn tất.')
    } catch(error) {
      void message.error(getApiErrorMessage(error, 'Không nộp được tệp.'))
    } finally {
      setUploadingQuestionId(null)
    }
  }

  const handleDeleteEssayFile=async (questionId: string, attachmentId: string) => {
    const previous=filesByQuestionId[questionId]??[]
    setFilesByQuestionId((current) => ({
      ...current,
      [questionId]: (current[questionId]??[]).filter((file) => file.attachmentId!==attachmentId),
    }))
    try {
      await attachmentOperations.remove(questionId, attachmentId)
      void message.success('Đã xóa tệp.')
    } catch(error) {
      setFilesByQuestionId((current) => ({ ...current, [questionId]: previous }))
      void message.error(getApiErrorMessage(error, 'Không xóa được tệp.'))
    }
  }

  return (
    <>
    <Modal open={browserEvents.resumeRequired} centered title="Tiếp tục làm bài" closable={false} keyboard={false} mask={{ closable: false }}
      footer={<Button type="primary" onClick={() => { antiCheat.clearWarning(); void browserEvents.enterFullscreen() }}>Tiếp tục làm bài</Button>}>
      <p>Bấm Tiếp tục làm bài để quay lại toàn màn hình. Thời gian làm bài vẫn đang chạy.</p>
      <p>Số vi phạm đã ghi nhận: {antiCheat.violationCount}. Thao tác chọn tệp hợp lệ được miễn ghi nhận.</p>
      {browserEvents.resumeError && <Alert type="error" title={browserEvents.resumeError} />}
    </Modal>
    <div inert={browserEvents.resumeRequired}>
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
      warningOpen={!browserEvents.resumeRequired && Boolean(antiCheat.warningIncidentId)}
      isFullscreen={browserEvents.isFullscreen}
      fullscreenSupported={browserEvents.fullscreenSupported}
      pendingViolationCount={antiCheat.pendingCount}
      sendingViolationCount={antiCheat.sendingCount}
      readOnly={submitHook.submitting||antiCheat.isTerminalSession}
      onConfirmWarning={() => {
        antiCheat.clearWarning()
      }}
      onEnterFullscreen={() => void browserEvents.enterFullscreen()}
      onRetryPendingViolations={() => void antiCheat.retryPendingEnvelopes()}
      onGoTo={goTo}
      onPrevious={() => goTo(flow.currentIndex-1)}
      onNext={() => goTo(flow.currentIndex+1)}
      onAnswer={handleAnswerMCQ}
      onAnswerTextChange={handleAnswerTextChange}
      onFilePickerOpen={browserEvents.beginFilePicker}
      onFilePickerClose={browserEvents.endFilePicker}
      onUploadEssayFile={handleUploadEssayFile}
      onDeleteEssayFile={handleDeleteEssayFile}
      onOcrEssayFile={(questionId, attachmentId) => attachmentOperations.recognize(questionId, attachmentId)}
      onApplyOcr={async (questionId, text) => {
        handleAnswerTextChange(questionId, text)
        await autosave.flush()
      }}
      essayFiles={(currentQuestionId? filesByQuestionId[currentQuestionId]:undefined)?.map((file) => ({
        attachmentId: file.attachmentId,
        originalName: file.originalName,
        contentType: file.contentType,
        url: file.url,
        previewUrl: file.previewUrl,
      }))}
      uploadingEssayFile={Boolean(currentQuestionId&&uploadingQuestionId===currentQuestionId)}
      onFlag={handleFlag}
      onOpenSubmit={submitHook.openSubmitModal}
      onCloseSubmit={submitHook.closeSubmitModal}
      onSubmit={() => void submitHook.submit()}
    />
    </div>
    </>
  )
}
