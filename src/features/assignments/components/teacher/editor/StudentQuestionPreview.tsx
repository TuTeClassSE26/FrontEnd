import { Input, Radio } from 'antd'
import { AssignmentQuestionPlayer } from '@/shared/components/question-content/AssignmentQuestionPlayer'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import type {
  AssignmentQuestion,
  AssignmentQuestionDraft,
  AssignmentQuestionSelectionMode,
} from '../../../types/assignmentQuestion.types'
import { assignmentQuestionToDraft } from '../../../hooks/teacher/useAssignmentQuestionDrafts'
import { getAssignmentQuestionLabel, getAssignmentQuestionNumber } from '../../../utils/assignmentQuestionPresentation'

interface StudentQuestionPreviewProps {
  question?: AssignmentQuestionDraft | AssignmentQuestion
  onChange?: (question: AssignmentQuestionDraft) => void
}

function asDraft(question: AssignmentQuestionDraft | AssignmentQuestion): AssignmentQuestionDraft {
  return 'preservedMcqOptions' in question ? question : assignmentQuestionToDraft(question)
}

export function StudentQuestionPreview({ question, onChange }: StudentQuestionPreviewProps) {
  if (!question) {
    return (
      <section className="teacher-exam-import__student-preview" aria-label="Xem trước câu hỏi">
        <div className="teacher-exam-import__student-preview-body">
          <p className="teacher-exam-import__student-preview-empty">Không có câu hỏi để xem trước.</p>
        </div>
      </section>
    )
  }

  const draft = asDraft(question)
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
      <div className="teacher-exam-import__student-preview-body">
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
          <aside className="teacher-exam-import__sample-answer" aria-label="Đáp án mẫu">
            <strong>Đáp án / cách giải mẫu</strong>
            {onChange ? (
              <>
                <Input.TextArea
                  aria-label="Nhập đáp án / cách giải mẫu"
                  value={draft.explanation}
                  autoSize={{ minRows: 2 }}
                  placeholder="Nhập đáp án / cách giải mẫu tại đây"
                  onChange={(event) => change({
                    explanation: event.target.value,
                    preservedEssayExplanation: event.target.value,
                  })}
                />
                {sampleAnswer ? <AssignmentRichContent content={sampleAnswer} /> : null}
              </>
            ) : sampleAnswer
              ? <AssignmentRichContent content={sampleAnswer} />
              : <p className="teacher-exam-import__sample-answer-placeholder">Nhập đáp án / cách giải mẫu tại đây</p>}
          </aside>
        ) : sampleAnswer ? (
          <aside className="teacher-exam-import__sample-answer" aria-label="Lời giải">
            <strong>Lời giải</strong>
            <AssignmentRichContent content={sampleAnswer} />
          </aside>
        ) : null}
      </div>
    </section>
  )
}
