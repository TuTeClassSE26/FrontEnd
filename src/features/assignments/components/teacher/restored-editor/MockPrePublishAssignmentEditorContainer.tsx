import { message } from 'antd'
import { useEffect, useState } from 'react'
import type { AssignmentQuestion, UpdateAssignmentQuestionInput } from '../../../types/assignmentQuestion.types'
import { createMockPrePublishAssignmentReview } from '@/mocks/assignments/prePublishAssignmentDraft.mock-data'
import { MockPrePublishAssignmentEditorScreen } from './MockPrePublishAssignmentEditorScreen'

interface MockPrePublishAssignmentEditorContainerProps {
  classId: string
  className?: string
  onBack: () => void
}

export function MockPrePublishAssignmentEditorContainer({ classId, className, onBack }: MockPrePublishAssignmentEditorContainerProps) {
  const [review, setReview] = useState(() => createMockPrePublishAssignmentReview(classId, className))
  useEffect(() => { setReview((current) => ({ ...current, className: className ?? current.className })) }, [className])
  const save = async (questionId: string, input: UpdateAssignmentQuestionInput): Promise<AssignmentQuestion> => {
    const question: AssignmentQuestion = {
      ...review.questions.find((item) => item.questionId === questionId)!,
      type: input.questionType === 'ESSAY' ? 'ESSAY' : input.questionType === 'TRUE_FALSE' ? 'TRUE_FALSE' : 'MULTIPLE_CHOICE',
      selectionMode: input.selectionMode,
      content: input.content,
      score: input.score,
      orderIndex: input.orderIndex,
      explanation: input.explanation,
      options: input.options.map((option, index) => ({ ...option, optionId: option.optionId || `${questionId}-option-${index + 1}` })),
    }
    setReview((current) => ({ ...current, questions: current.questions.map((item) => item.questionId === questionId ? question : item) }))
    return question
  }
  return <MockPrePublishAssignmentEditorScreen
    onSave={save}
    onSaveScores={async (scores) => {
      setReview((current) => ({ ...current, questions: current.questions.map((question) => ({ ...question, score: scores.find((item) => item.questionId === question.questionId)?.score ?? question.score })) }))
    }}
    onTitleChange={(title) => setReview((current) => ({ ...current, job: { ...current.job, examName: title } }))}
    review={review}
    onBack={onBack}
    onPublishMock={() => void message.info('Đây là đề nháp mock. Thao tác xuất bản không tạo dữ liệu thật.')}
  />
}
