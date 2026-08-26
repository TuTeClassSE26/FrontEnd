import type { Assignment } from '@/features/assignments/types/assignment.types'
import type { AssignmentQuestion } from '@/features/assignments/types/assignmentQuestion.types'
import type { StudentAttempt } from '../../../types/attempt.types'
import type { AutosaveStatus } from '../../../hooks/student/useAutosaveAnswers'
import { AttemptHeader } from './AttemptHeader'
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
  onGoTo: (index: number) => void
  onPrevious: () => void
  onNext: () => void
  onAnswer: (questionId: string, optionId: string) => void
  onFlag: (questionId: string) => void
  onOpenSubmit: () => void
  onCloseSubmit: () => void
  onSubmit: () => void
}

export function StudentAttemptScreen(props: Props) {
  const { assignment, questions, attempt, currentIndex, remainingSeconds, autosaveStatus } = props
  const question = questions[currentIndex]
  if (!question) return null

  const answer = attempt.answers.find((item) => item.questionId === question.questionId)
  const answeredIds = new Set(attempt.answers.map((item) => item.questionId))
  const flaggedIds = new Set(attempt.flaggedQuestionIds)

  return (
    <main className="student-attempt-page">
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
        <section className="attempt-main-panel">
          <AttemptHeader answered={answeredIds.size} total={questions.length} autosaveStatus={autosaveStatus} />
          <AttemptQuestionView
            question={question}
            selectedOptionId={answer?.optionId}
            flagged={flaggedIds.has(question.questionId)}
            isFirst={currentIndex === 0}
            isLast={currentIndex === questions.length - 1}
            onAnswer={(optionId) => props.onAnswer(question.questionId, optionId)}
            onFlag={() => props.onFlag(question.questionId)}
            onPrevious={props.onPrevious}
            onNext={props.onNext}
          />
        </section>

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
    </main>
  )
}
