import { message } from 'antd'
import { useMemo, useState } from 'react'
import { createMockPrePublishAssignmentEditor } from '@/mocks/assignments/prePublishAssignmentDraft.mock-data'
import type { AssignmentQuestionDraft } from '../../../types/assignmentQuestion.types'
import { RestoredAssignmentEditorScreen } from './RestoredAssignmentEditorScreen'

interface MockPrePublishAssignmentEditorContainerProps {
  classId: string
  className?: string
  onBack: () => void
}

export function MockPrePublishAssignmentEditorContainer({ classId, className, onBack }: MockPrePublishAssignmentEditorContainerProps) {
  const initialData = useMemo(() => createMockPrePublishAssignmentEditor(classId, className), [classId, className])
  const [title, setTitle] = useState(initialData.title)
  const [questions, setQuestions] = useState(initialData.questions)
  const [deadline, setDeadline] = useState(initialData.deadline)
  const [durationMinutes, setDurationMinutes] = useState(initialData.durationMinutes)

  const updateQuestion = (questionId: string, nextQuestion: AssignmentQuestionDraft) => {
    setQuestions((current) => current.map((question) => question.questionId === questionId ? nextQuestion : question))
  }

  return <RestoredAssignmentEditorScreen
    mode="pre_publish_mock"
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
    onPublish={() => void message.info('Đây là đề nháp mock. Thao tác xuất bản không tạo dữ liệu thật.')}
  />
}
