import { Radio } from 'antd'
import type { Ref } from 'react'
import { RubricEditor } from '@/features/grading'
import { AssignmentQuestionPlayer } from '@/shared/components/question-content/AssignmentQuestionPlayer'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import type {
  AssignmentQuestion,
  AssignmentQuestionDraft,
  AssignmentQuestionSelectionMode,
} from '../../../types/assignmentQuestion.types'
import { assignmentQuestionToDraft } from '../../../hooks/teacher/useAssignmentQuestionDrafts'
import { getAssignmentQuestionLabel, getAssignmentQuestionNumber } from '../../../utils/assignmentQuestionPresentation'
import { useAssignmentEditorMedia } from './assignmentEditorMedia'

interface StudentQuestionPreviewProps {
  question?: AssignmentQuestionDraft | AssignmentQuestion
  onChange?: (question: AssignmentQuestionDraft) => void
  scrollRef?: Ref<HTMLDivElement>
  onStartEdit?: () => void
  jobId?: string
}

function asDraft(question: AssignmentQuestionDraft | AssignmentQuestion): AssignmentQuestionDraft {
  return 'preservedMcqOptions' in question ? question : assignmentQuestionToDraft(question)
}

export function StudentQuestionPreview({ question, onChange, scrollRef, onStartEdit, jobId }: StudentQuestionPreviewProps) {
  if (!question) {
    return (
      <section className="teacher-exam-import__student-preview" aria-label="Xem trước câu hỏi">
        <div ref={scrollRef} className="teacher-exam-import__student-preview-body">
          <p className="teacher-exam-import__student-preview-empty">Không có câu hỏi để xem trước.</p>
        </div>
      </section>
    )
  }

  const draft = asDraft(question)
  const media = useAssignmentEditorMedia()
  const sampleAnswer = draft.explanation.trim()
  const change = (patch: Partial<AssignmentQuestionDraft>) => onChange?.({ ...draft, ...patch })
  const changeSelectionMode = (selectionMode: AssignmentQuestionSelectionMode) => change({
    selectionMode,
    options: selectionMode === 'SINGLE'
      ? draft.options.map((option) => ({ ...option, isCorrect: false }))
      : draft.options,
  })
  const toggleCorrect = (optionKey: string) => {
    const options = draft.options.map((option) => {
      const key = option.optionId || option.clientKey
      if (draft.selectionMode === 'MULTIPLE') {
        return key === optionKey ? { ...option, isCorrect: !option.isCorrect } : option
      }
      return { ...option, isCorrect: key === optionKey }
    })
    change({ options, preservedMcqOptions: options })
  }

  return (
    <section className="teacher-exam-import__student-preview" aria-label="Xem trước câu hỏi">
      <div ref={scrollRef} className="teacher-exam-import__student-preview-body">
        <AssignmentQuestionPlayer
          mode="answerKey"
          showNavigation={false}
          questionType={draft.type}
          selectionMode={draft.selectionMode}
          questionNumber={getAssignmentQuestionNumber(draft)}
          questionLabel={getAssignmentQuestionLabel(draft)}
          score={draft.score}
          content={draft.content}
          imageKey={draft.imageKey}
          imageUrl={draft.imageUrl}
          figureUrls={media.figureUrls}
          headerExtra={draft.type === 'MULTIPLE_CHOICE' && onChange ? (
            <div className="teacher-exam-import__answer-mode is-inline">
              <Radio.Group
                aria-label="Kiểu đáp án"
                value={draft.selectionMode}
                onChange={(event) => changeSelectionMode(event.target.value)}
              >
                <Radio value="SINGLE">Một đáp án</Radio>
                <Radio value="MULTIPLE">Nhiều đáp án</Radio>
              </Radio.Group>
            </div>
          ) : undefined}
          options={draft.options.map((option, index) => ({
            optionId: option.optionId || option.clientKey || `option-${index}`,
            label: option.label ?? String.fromCharCode(65 + index),
            content: option.content,
            isCorrect: option.isCorrect,
          }))}
          flagged={false}
          isFirst
          isLast
          onToggleCorrect={onChange ? toggleCorrect : undefined}
          onPrevious={() => undefined}
          onNext={() => undefined}
        />
        {draft.type === 'ESSAY' ? (
          <RubricEditor
            assignmentId={jobId}
            questionId={draft.questionId}
            questionContent={draft.content}
            maxScore={draft.score}
            initialRubric={draft.rubric || (draft.explanation ? { steps: [], finalAnswer: draft.explanation } as any : null)}
            onRubricChange={(rubric) => {
              if (onChange) {
                change({
                  rubric,
                  explanation: rubric.finalAnswer ?? draft.explanation,
                  preservedEssayExplanation: rubric.finalAnswer ?? draft.explanation,
                })
              }
            }}
            onStartEdit={onStartEdit}
            isReadOnly={true}
            onFinalAnswerChange={(finalAnswer) => {
              if (onChange) {
                change({
                  explanation: finalAnswer,
                  preservedEssayExplanation: finalAnswer,
                })
              }
            }}
          />
        ) : sampleAnswer ? (
          <aside className="teacher-exam-import__sample-answer" aria-label="Lời giải">
            <strong>Lời giải</strong>
            <AssignmentRichContent content={sampleAnswer} figureUrls={media.figureUrls} />
          </aside>
        ) : null}
      </div>
    </section>
  )
}


