import type { TeacherReferenceContext } from '@/features/grading'
import { RubricEditor, normalizeRubricPayload } from '@/features/grading'
import { AssignmentQuestionPlayer } from '@/shared/components/question-content/AssignmentQuestionPlayer'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { StemVisualReviewContainer } from './StemVisualReviewContainer'
import { Radio } from 'antd'
import { useMemo, type RefObject } from 'react'
import { assignmentQuestionToDraft } from '../../../utils/assignmentQuestionDraft'
import type {
  AssignmentQuestion,
  AssignmentQuestionDraft,
  AssignmentQuestionSelectionMode,
} from '../../../types/assignmentQuestion.types'
import { getAssignmentQuestionLabel, getAssignmentQuestionNumber } from '../../../utils/assignmentQuestionPresentation'
import { useAssignmentEditorMedia } from './assignmentEditorMedia'

interface StudentQuestionPreviewProps {
  visualDirty?: boolean
  question?: AssignmentQuestionDraft | AssignmentQuestion
  onChange?: (question: AssignmentQuestionDraft) => void
  onStartEdit?: () => void
  jobId?: string
  scrollRef?: RefObject<HTMLDivElement | null>
  onRubricGeneratingChange?: (generating: boolean) => void
  teacherReferenceContext?: TeacherReferenceContext
  prepareTeacherReferenceContext?: () => Promise<TeacherReferenceContext>
}

function asDraft(question: AssignmentQuestionDraft | AssignmentQuestion): AssignmentQuestionDraft {
  return 'preservedMcqOptions' in question ? question : assignmentQuestionToDraft(question)
}

export function StudentQuestionPreview({
  question,
  visualDirty,
  onChange,
  scrollRef,
  onStartEdit,
  jobId,
  onRubricGeneratingChange,
  teacherReferenceContext,
  prepareTeacherReferenceContext,
}: StudentQuestionPreviewProps) {
  const media = useAssignmentEditorMedia()
  const draft = question ? asDraft(question) : null
  const sampleAnswer = draft?.explanation.trim() ?? ''
  const effectiveRubric = useMemo(() => {
    if (!draft) return null
    if (draft.rubric) return normalizeRubricPayload(draft.rubric)
    if (draft.explanation) {
      return normalizeRubricPayload({
        rubricId: `rubric-${draft.questionId}`,
        assignmentId: jobId || '',
        questionId: draft.questionId,
        finalAnswer: draft.explanation,
        steps: [],
      })
    }
    return null
  }, [draft, jobId])

  if (!draft) {
    return (
      <section className="teacher-exam-import__student-preview" aria-label="Xem trước câu hỏi">
        <div className="teacher-exam-import__student-preview-body">
          <p className="teacher-exam-import__student-preview-empty">Không có câu hỏi để xem trước.</p>
        </div>
      </section>
    )
  }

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
          afterStem={jobId ? <StemVisualReviewContainer mode="preview" jobId={jobId} questionId={draft.questionId} revision={draft.questionVersion} dirty={visualDirty} /> : undefined}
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
            label: draft.type === 'TRUE_FALSE'
              ? String.fromCharCode(97 + index)
              : option.label ?? String.fromCharCode(65 + index),
            content: option.content,
            isCorrect: option.isCorrect,
          }))}
          onStatementVerdict={onChange && draft.type === 'TRUE_FALSE'
            ? (optionId, value) => {
              const options = draft.options.map((option, index) => {
                const key = option.optionId || option.clientKey || `option-${index}`
                return key === optionId ? { ...option, isCorrect: value } : option
              })
              change({ options, preservedMcqOptions: options })
            }
            : undefined}
          flagged={false}
          isFirst
          isLast
          onToggleCorrect={onChange ? toggleCorrect : undefined}
          onPrevious={() => undefined}
          onNext={() => undefined}
        />
        {draft.type === 'ESSAY' ? (
          <aside className="teacher-exam-import__sample-answer">
            <RubricEditor
              confirmGeneration={`Câu ${getAssignmentQuestionNumber(draft)}`}
              teacherReferenceContext={teacherReferenceContext}
              prepareTeacherReferenceContext={prepareTeacherReferenceContext}
              onGenerationStateChange={onRubricGeneratingChange}
              // jobId is the import job, not an assignment: the rubric is persisted with the question draft
              // (same as QuestionEditor), never through SaveRubric, which would 404 on the job id.
              assignmentId=""
              questionId={draft.questionId}
              questionContent={draft.content}
              maxScore={draft.score}
              initialRubric={effectiveRubric}
              onRubricChange={
                onChange
                  ? (rubric) =>
                    change({
                      rubric,
                      explanation: rubric.finalAnswer || draft.explanation,
                      preservedEssayExplanation: rubric.finalAnswer || draft.explanation,
                    })
                  : undefined
              }
              onFinalAnswerChange={
                onChange
                  ? (finalAnswer) =>
                    change({
                      explanation: finalAnswer,
                      preservedEssayExplanation: finalAnswer,
                      rubric: draft.rubric
                        ? { ...draft.rubric, finalAnswer }
                        : normalizeRubricPayload({
                          rubricId: `rubric-${draft.questionId}`,
                          assignmentId: jobId || '',
                          questionId: draft.questionId,
                          finalAnswer,
                          steps: [],
                        }),
                    })
                  : undefined
              }
              onStartEdit={onStartEdit}
              isReadOnly={true}
              autosave
              finalAnswerLabel="Đáp án mẫu"
            />
          </aside>
        ) : sampleAnswer ? (
          <aside className="teacher-exam-import__sample-answer" aria-label="Lời giải">
            <strong>Lời giải</strong>
            <AssignmentRichContent content={sampleAnswer} figureUrls={media.figureUrls} />
          </aside>
        ) : (
          <aside
            className="teacher-exam-import__sample-answer teacher-exam-import__sample-answer-placeholder"
            aria-label="Lời giải"
            onClick={onStartEdit}
          >
            <div className="teacher-exam-import__sample-answer-card">
              <div className="teacher-exam-import__sample-answer-info">
                <p className="teacher-exam-import__sample-answer-placeholder">Chưa có lời giải chi tiết</p>
                <small>Bấm vào để thêm lời giải cho câu hỏi này</small>
              </div>
            </div>
          </aside>
        )}
      </div>
    </section>
  )
}
