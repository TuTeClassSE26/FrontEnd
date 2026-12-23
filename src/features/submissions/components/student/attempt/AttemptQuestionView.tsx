import { StudentEssayAnswerBox } from '@/features/submissions/components/student/attempt/StudentEssayAnswerBox'
import { AssignmentQuestionPlayer,type AssignmentQuestionPlayerFile } from '@/shared/components/question-content/AssignmentQuestionPlayer'
import { parseTrueFalseAnswer, serializeTrueFalseAnswer } from '@/shared/components/question-content/trueFalseAnswer'
import type { AttemptQuestion as AssignmentQuestion } from '../../../types/attemptView.types'
import type { StudentAttachmentOcrResult } from '../../../types/studentAttemptApi.types'

interface Props {
  question: AssignmentQuestion
  selectedOptionId?: string
  answerText?: string
  essayFiles?: AssignmentQuestionPlayerFile[]
  uploadingEssayFile?: boolean
  flagged: boolean
  isFirst: boolean
  isLast: boolean
  readOnly?: boolean
  disabled?: boolean
  onAnswer: (optionId: string) => void
  onAnswerTextChange: (answerText: string) => void
  onFilePickerOpen?: () => void
  onFilePickerClose?: () => void
  onUploadEssayFile?: (file: File) => void
  onDeleteEssayFile?: (attachmentId: string) => void
  onOcrEssayFile?: (attachmentId: string) => Promise<StudentAttachmentOcrResult>
  onApplyOcr?: (text: string) => Promise<void>
  onFlag: () => void
  onPrevious: () => void
  onNext: () => void
}

export function AttemptQuestionView({
  question,
  selectedOptionId,
  answerText,
  essayFiles,
  uploadingEssayFile,
  flagged,
  isFirst,
  isLast,
  readOnly,
  disabled,
  onAnswer,
  onAnswerTextChange,
  onFilePickerOpen,
  onFilePickerClose,
  onUploadEssayFile,
  onDeleteEssayFile,
  onFlag,
  onPrevious,
  onNext,
}: Props) {
  const isLocked = Boolean(readOnly || disabled)
  const questionNumber = question.order ?? question.orderIndex ?? 1
  const isTrueFalse = question.type === 'TRUE_FALSE'
  const statementVerdicts = isTrueFalse ? parseTrueFalseAnswer(answerText) : undefined
  return (
    <AssignmentQuestionPlayer
      mode={isLocked ? 'readonly' : 'interactive'}
      questionNumber={questionNumber}
      questionType={question.type}
      selectionMode={question.selectionMode}
      content={question.content}
      visual={question.visual}
      imageKey={question.imageKey}
      imageUrl={question.imageUrl}
      figureUrls={question.figureUrls}
      figurePreviewUrls={question.figurePreviewUrls}
      options={question.options.map((option, index) => ({
        optionId: option.optionId,
        label: option.label ?? String.fromCharCode(isTrueFalse ? 97 + index : 65 + index),
        content: option.content,
      }))}
      statementVerdicts={statementVerdicts}
      onStatementVerdict={isTrueFalse
        ? (optionId, value) => onAnswerTextChange(serializeTrueFalseAnswer({ ...statementVerdicts, [optionId]: value }))
        : undefined}
      selectedOptionId={selectedOptionId}
      answerText={answerText}
      renderEssayEditor={editor => <StudentEssayAnswerBox key={question.questionId}
        value={editor.value} onChange={editor.onChange} readOnly={isLocked}
        uploading={uploadingEssayFile}
        onUploadFile={onUploadEssayFile}
        onFilePickerOpen={onFilePickerOpen}
        onFilePickerClose={onFilePickerClose} />}
      essayFiles={essayFiles}
      uploadingEssayFile={uploadingEssayFile}
      flagged={flagged}
      isFirst={isFirst}
      isLast={isLast}
      onSelectOption={onAnswer}
      onAnswerTextChange={onAnswerTextChange}
      onFilePickerOpen={onFilePickerOpen}
      onFilePickerClose={onFilePickerClose}
      onUploadEssayFile={onUploadEssayFile}
      onDeleteEssayFile={onDeleteEssayFile}
      onToggleFlag={onFlag}
      onPrevious={onPrevious}
      onNext={onNext}
    />
  )
}
