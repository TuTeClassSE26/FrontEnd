import { message } from 'antd'
import { useMemo, useState } from 'react'
import { confirmDialog } from '@/shared/components/ConfirmDialog'
import { createMockRestoredAssignmentEditor } from '@/mocks/assignments/restoredAssignmentEditor.mock-data'
import { publishRestoredMockAssignment } from '@/mocks/assignments/assignmentSoftDelete.mock-store'
import type { AssignmentQuestionDraft } from '../../../types/assignmentQuestion.types'
import { RestoredAssignmentEditorScreen } from './RestoredAssignmentEditorScreen'

interface RestoredAssignmentEditorContainerProps {
  assignmentId: string
  onBack: () => void
  onPublished: () => void
}

export function RestoredAssignmentEditorContainer({ assignmentId, onBack, onPublished }: RestoredAssignmentEditorContainerProps) {
  const initialData = useMemo(() => createMockRestoredAssignmentEditor(assignmentId), [assignmentId])
  const [title, setTitle] = useState(initialData.title)
  const [questions, setQuestions] = useState(initialData.questions)
  const [deadline, setDeadline] = useState(initialData.deadline)
  const [durationMinutes, setDurationMinutes] = useState(initialData.durationMinutes)

  const updateQuestion = (questionId: string, nextQuestion: AssignmentQuestionDraft) => {
    setQuestions((current) => current.map((question) => question.questionId === questionId ? nextQuestion : question))
  }

  return <RestoredAssignmentEditorScreen
    mode="restored"
    data={initialData}
    title={title}
    questions={questions}
    deadline={deadline}
    durationMinutes={durationMinutes}
    onBack={onBack}
    onTitleChange={setTitle}
    onQuestionChange={updateQuestion}
    onDeadlineChange={setDeadline}
    onDurationChange={setDurationMinutes}
    onPublish={() => {
      void confirmDialog({
        type: 'primary',
        title: 'Xuất bản lại bài tập',
        content: 'Bài tập sẽ xuất hiện lại cho học sinh và có thể được chấm điểm.',
        confirmText: 'Xuất bản lại',
        onConfirm: () => {
          publishRestoredMockAssignment(assignmentId)
          void message.success('Đã xuất bản lại bài tập thành công.')
          onPublished()
        },
      })
    }}
  />
}
