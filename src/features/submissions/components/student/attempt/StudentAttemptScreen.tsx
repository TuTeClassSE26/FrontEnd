import { AssignmentAttachmentPreview } from '@/shared/components/question-content/AssignmentAttachmentPreview'
import {
AssignmentDocumentPreviewContext,
type AssignmentDocumentTarget,
} from '@/shared/components/question-content/assignmentDocumentPreview'
import { Grid,Splitter } from 'antd'
import { useCallback,useState } from 'react'
import type { AutosaveStatus } from '../../../hooks/student/useAutosaveAnswers'
import type { StudentAttempt } from '../../../types/attempt.types'
import type { AttemptAssignment as Assignment,AttemptQuestion as AssignmentQuestion } from '../../../types/attemptView.types'
import { getAnsweredQuestionIds } from '../../../utils/attemptAnswers'
import { AntiCheatWarningDialog } from './AntiCheatWarningDialog'
import { AttemptHeader } from './AttemptHeader'
import { AttemptProtectionNotice } from './AttemptProtectionNotice'
import { AttemptQuestionNavigator } from './AttemptQuestionNavigator'
import { AttemptQuestionView } from './AttemptQuestionView'
import { AttemptTimer } from './AttemptTimer'
import { SubmitAttemptDialog } from './SubmitAttemptDialog'

interface Props {
  assignment: Assignment
  questions: AssignmentQuestion[]
  attempt: StudentAttempt
  currentIndex: number
  remainingSeconds: number
  autosaveStatus: AutosaveStatus
  submitOpen: boolean
  submitting: boolean
  violationCount: number
  warningOpen: boolean
  reportError?: string | null
  isFullscreen: boolean
  fullscreenSupported: boolean
  pendingViolationCount: number
  sendingViolationCount?: number
  readOnly?: boolean
  onConfirmWarning: () => void
  onEnterFullscreen: () => void
  onRetryPendingViolations: () => void
  onGoTo: (index: number) => void
  onPrevious: () => void
  onNext: () => void
  onAnswer: (questionId: string, optionId: string) => void
  onAnswerTextChange: (questionId: string, answerText: string) => void
  onFilePickerOpen?: () => void
  onFilePickerClose?: () => void
  onUploadEssayFile?: (questionId: string, file: File) => void
  onDeleteEssayFile?: (questionId: string, attachmentId: string) => void
  onOcrEssayFile?: (questionId: string, attachmentId: string) => Promise<import('../../../types/studentAttemptApi.types').StudentAttachmentOcrResult>
  onApplyOcr?: (questionId: string, text: string) => Promise<void>
  essayFiles?: import('@/shared/components/question-content/AssignmentQuestionPlayer').AssignmentQuestionPlayerFile[]
  uploadingEssayFile?: boolean
  onFlag: (questionId: string) => void
  onOpenSubmit: () => void
  onCloseSubmit: () => void
  onSubmit: () => void
}

export function StudentAttemptScreen(props: Props) {
  const { assignment, questions, attempt, currentIndex, remainingSeconds, autosaveStatus } = props
  const question = questions[currentIndex]
  const screens = Grid.useBreakpoint()
  const useResizablePreview = Boolean(screens.md)
  const [documentPreview, setDocumentPreview] = useState<AssignmentDocumentTarget | null>(null)
  const [documentCollapsed, setDocumentCollapsed] = useState(false)
  const openDocument = useCallback((target: AssignmentDocumentTarget) => {
    setDocumentPreview(target)
    setDocumentCollapsed(false)
  }, [])
  if (!question) return null

  const answer = attempt.answers.find((item) => item.questionId === question.questionId)
  const answeredIds = getAnsweredQuestionIds(attempt.answers)
  const flaggedIds = new Set(attempt.flaggedQuestionIds)
  const previewPane = documentPreview ? (
    <AssignmentAttachmentPreview
      target={documentPreview}
      collapsed={documentCollapsed}
      onToggleCollapsed={() => setDocumentCollapsed((value) => !value)}
      onClose={() => setDocumentPreview(null)}
    />
  ) : null
  const mainPanel = (
    <section className="attempt-main-panel">
      <AttemptHeader
        answered={answeredIds.size}
        total={questions.length}
        autosaveStatus={autosaveStatus}
        violationCount={props.violationCount}
      />
      <AttemptQuestionView
        question={question}
        selectedOptionId={answer?.optionId ?? undefined}
        answerText={answer?.answerText ?? ''}
        flagged={flaggedIds.has(question.questionId)}
        isFirst={currentIndex === 0}
        isLast={currentIndex === questions.length - 1}
        readOnly={props.readOnly}
        onAnswer={(optionId) => props.onAnswer(question.questionId, optionId)}
        onAnswerTextChange={(answerText) => props.onAnswerTextChange(question.questionId, answerText)}
        onFilePickerOpen={props.onFilePickerOpen}
        onFilePickerClose={props.onFilePickerClose}
        onUploadEssayFile={props.onUploadEssayFile ? (file) => props.onUploadEssayFile?.(question.questionId, file) : undefined}
        onDeleteEssayFile={props.onDeleteEssayFile ? (attachmentId) => props.onDeleteEssayFile?.(question.questionId, attachmentId) : undefined}
        essayFiles={props.essayFiles}
        uploadingEssayFile={props.uploadingEssayFile}
        onOcrEssayFile={props.onOcrEssayFile ? id => props.onOcrEssayFile!(question.questionId, id) : undefined}
        onApplyOcr={props.onApplyOcr ? text => props.onApplyOcr!(question.questionId, text) : undefined}
        onFlag={() => props.onFlag(question.questionId)}
        onPrevious={props.onPrevious}
        onNext={props.onNext}
      />
    </section>
  )

  const workspace = documentPreview ? (
    documentCollapsed || !useResizablePreview ? (
      <div className={`student-attempt-workspace${documentCollapsed ? ' is-preview-collapsed' : ''}`}>
        {previewPane}
        {mainPanel}
      </div>
    ) : (
      <div className="student-attempt-workspace student-attempt-workspace--split">
        <Splitter className="student-attempt-workspace__splitter">
          <Splitter.Panel defaultSize="42%" min="260" max="72%">
            {previewPane}
          </Splitter.Panel>
          <Splitter.Panel min="360">
            {mainPanel}
          </Splitter.Panel>
        </Splitter>
      </div>
    )
  ) : mainPanel

  return (
    <AssignmentDocumentPreviewContext.Provider value={openDocument}>
    <main className="student-attempt-page">
      <AttemptProtectionNotice
        isFullscreen={props.isFullscreen}
        fullscreenSupported={props.fullscreenSupported}
        pendingCount={props.pendingViolationCount}
        sendingCount={props.sendingViolationCount}
        reportError={props.reportError}
        onEnterFullscreen={props.onEnterFullscreen}
        onRetryPending={props.onRetryPendingViolations}
      />

      <header className="student-attempt-title">
        <div>
          <h1>{assignment.title}</h1>
          <p>
            Bài tập lớp học <span>•</span> {assignment.topic}
          </p>
        </div>
        <AttemptTimer remainingSeconds={remainingSeconds} />
      </header>

      <div className="student-attempt-layout">
        {workspace}

        <AttemptQuestionNavigator
          total={questions.length}
          currentIndex={currentIndex}
          answeredIds={answeredIds}
          questionIds={questions.map((item) => item.questionId)}
          flaggedIds={flaggedIds}
          onSelect={props.onGoTo}
          onSubmit={props.onOpenSubmit}
        />
      </div>

      <SubmitAttemptDialog
        open={props.submitOpen}
        answered={answeredIds.size}
        total={questions.length}
        submitting={props.submitting}
        onCancel={props.onCloseSubmit}
        onConfirm={props.onSubmit}
      />

      <AntiCheatWarningDialog
        open={props.warningOpen}
        violationCount={props.violationCount}
        pendingCount={props.pendingViolationCount}
        onConfirm={props.onConfirmWarning}
      />
    </main>
    </AssignmentDocumentPreviewContext.Provider>
  )
}

