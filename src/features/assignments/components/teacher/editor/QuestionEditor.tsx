import type { TeacherReferenceContext } from '@/features/grading'
import { RubricEditor,normalizeRubricPayload } from '@/features/grading'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { containsMarkdownImage } from '@/shared/components/question-content/mathpixMarkdown'
import { DeleteOutlined,PlusOutlined,SendOutlined } from '@ant-design/icons'
import { Alert,Button,Checkbox,Input,InputNumber,Radio } from 'antd'
import { useEffect,useMemo,useRef,useState,type ReactNode } from 'react'
import { assignmentDraftToUpdateInput,assignmentQuestionToDraft } from '../../../hooks/teacher/useAssignmentQuestionDrafts'
import { useQuestionAiEdit } from '../../../hooks/teacher/useQuestionAiEdit'
import { mapAssignmentQuestionResponse } from '../../../services/assignmentReviewMapper'
import type {
AssignmentQuestionDraft,
AssignmentQuestionDraftOption,
AssignmentQuestionSelectionMode,
AssignmentQuestionType,
} from '../../../types/assignmentQuestion.types'
import type { ExamImportReviewQuestionResponseDto } from '../../../types/assignmentReview.types'
import { AssignmentRichTextEditor } from './AssignmentRichTextEditor'
import { EditorSaveIndicator } from './EditorSaveIndicator'
import { QuestionTagEditor, QuestionTagSummary } from './QuestionTagEditor'
import { StemVisualReviewContainer } from './StemVisualReviewContainer'
import { QuestionMediaBridge,useAssignmentEditorMedia } from './assignmentEditorMedia'
import { ensureChoiceMathMarkdown,stripTrailingMcqChoiceDump } from './questionAiProposal'

interface QuestionEditorProps {
  question: AssignmentQuestionDraft
  dirty?: boolean
  isSaving?: boolean
  errorMessage: string | null
  /** The server holds a newer version; saving is paused until one of the two versions is chosen. */
  hasConflict?: boolean
  onKeepMine?: () => void
  onTakeServer?: () => void
  onChange: (question: AssignmentQuestionDraft) => void
  onScoreChange?: (score: number) => void
  scoreMin?: number
  scoreMax?: number
  scoreDisabled?: boolean
  showSaveIndicator?: boolean
  showAiAssist?: boolean
  jobId?: string
  visualDirty?: boolean
  onRubricGeneratingChange?: (generating: boolean) => void
  /** An AI-generated barem reached this question: save it now instead of waiting for "Xong". */
  onAiRubricApplied?: () => void
  teacherReferenceContext?: TeacherReferenceContext
  prepareTeacherReferenceContext?: () => Promise<TeacherReferenceContext>
  subjectId?: string
  gradeId?: string
  textbookSeriesId?: string | null
}

const AI_CHIPS = [
  { label: 'Rút gọn đề', prompt: 'Rút gọn đề bài, giữ nguyên ý, đáp án, markdown, công thức $...$ và ảnh.' },
  { label: 'Sửa công thức', prompt: 'Sửa công thức toán (LaTeX $...$), giữ markdown, bảng tabular và ảnh.' },
  { label: 'Viết lời giải', prompt: 'Viết lời giải chi tiết cho câu này. Không đổi đề và đáp án trừ khi sai rõ.' },
  { label: 'Đổi TN ↔ tự luận', prompt: 'Đổi loại câu giữa trắc nghiệm và tự luận. Nếu đổi sang trắc nghiệm: tách A, B, C, D ra choices, xóa khỏi đề; mỗi phương án bọc công thức $...$. Giữ markdown và ảnh.' },
]

function applyProposedQuestion(current: AssignmentQuestionDraft, proposed: ExamImportReviewQuestionResponseDto): AssignmentQuestionDraft {
  const isMcq = proposed.questionType === 'MCQ'
  const choices = (proposed.choices ?? []).map((choice) => ({
    ...choice,
    content: ensureChoiceMathMarkdown(choice.content),
  }))
  const mapped = assignmentQuestionToDraft(mapAssignmentQuestionResponse({
    ...proposed,
    content: isMcq ? stripTrailingMcqChoiceDump(proposed.content) : proposed.content,
    questionId: current.questionId,
    score: current.score,
    reviewIssues: proposed.reviewIssues ?? [],
    choices,
    imageKey: current.imageKey,
    imageUrl: current.imageUrl,
    pageNumber: current.pageNumber,
  }))
  return {
    ...mapped,
    score: current.score,
    imageKey: current.imageKey,
    imageUrl: current.imageUrl,
    pageNumber: current.pageNumber,
  }
}

let draftOptionSequence = 0
const statementLabel = (index: number) => String.fromCharCode(97 + index)
const createOption = (questionId: string, index: number): AssignmentQuestionDraftOption => ({
  optionId: '',
  clientKey: `${questionId}-option-${++draftOptionSequence}`,
  label: String.fromCharCode(65 + index),
  content: '',
  isCorrect: false,
  orderIndex: index + 1,
})

const createStatement = (questionId: string, index: number): AssignmentQuestionDraftOption => ({
  ...createOption(questionId, index),
  label: statementLabel(index),
})

function RichField({ label, value, onChange, compact, toolbarExtra, contentBelow }: { label: string; value: string; onChange: (value: string) => void; compact?: boolean; toolbarExtra?: ReactNode; contentBelow?: ReactNode }) {
  return <AssignmentRichTextEditor label={label} value={value} onChange={onChange} compact={compact} toolbarExtra={toolbarExtra} contentBelow={contentBelow} />
}

function ExistingIllustration({
  question,
  onRemove,
}: {
  question: AssignmentQuestionDraft
  onRemove?: () => void
}) {
  const media = useAssignmentEditorMedia()
  if (!question.imageUrl || containsMarkdownImage(question.content, question.imageKey)) return null
  return (
    <div className="teacher-exam-import__existing-image">
      <div className="teacher-exam-import__existing-image-head">
        <span>Ảnh minh họa</span>
        {onRemove ? (
          <button type="button" onClick={onRemove}>Xóa</button>
        ) : null}
      </div>
      <AssignmentRichContent
        content=""
        imageKey={question.imageKey}
        imageUrl={question.imageUrl}
        figureUrls={media.figureUrls}
      />
    </div>
  )
}

function QuestionDraftFields({
  question,
  onChange,
  namePrefix,
}: {
  question: AssignmentQuestionDraft
  onChange: (next: AssignmentQuestionDraft) => void
  namePrefix: string
}) {
  const isMultipleChoice = question.type === 'MULTIPLE_CHOICE'
  const isTrueFalse = question.type === 'TRUE_FALSE'
  const change = (patch: Partial<AssignmentQuestionDraft>) => onChange({ ...question, ...patch })
  const changeType = (type: AssignmentQuestionType) => {
    if (type === question.type) return
    if (type === 'ESSAY') {
      change({
        type,
        preservedMcqOptions: question.options,
        preservedMcqExplanation: question.explanation ?? '',
        options: [],
        explanation: question.preservedEssayExplanation,
      })
      return
    }
    const source = question.preservedMcqOptions.length >= 2
      ? question.preservedMcqOptions
      : Array.from({ length: 4 }, (_, index) => type === 'TRUE_FALSE'
        ? createStatement(question.questionId, index)
        : createOption(question.questionId, index))
    const options = source.map((option, index) => ({
      ...option,
      label: type === 'TRUE_FALSE' ? statementLabel(index) : String.fromCharCode(65 + index),
      orderIndex: index + 1,
    }))
    change({
      type,
      options,
      explanation: question.preservedMcqExplanation,
      preservedEssayExplanation: question.explanation ?? '',
      preservedMcqOptions: options,
      selectionMode: options.filter((option) => option.isCorrect).length > 1 ? 'MULTIPLE' : 'SINGLE',
    })
  }
  const updateOptions = (options: AssignmentQuestionDraftOption[]) => {
    const normalized = options.map((option, index) => ({
      ...option,
      label: question.type === 'TRUE_FALSE' ? statementLabel(index) : String.fromCharCode(65 + index),
      orderIndex: index + 1,
    }))
    change({ options: normalized, preservedMcqOptions: normalized })
  }
  const setCorrect = (clientKey: string) => updateOptions(question.options.map((option) => question.selectionMode === 'MULTIPLE'
    ? option.clientKey === clientKey ? { ...option, isCorrect: !option.isCorrect } : option
    : { ...option, isCorrect: option.clientKey === clientKey }))
  const setExplanation = (explanation: string) => change(isMultipleChoice || isTrueFalse
    ? { explanation, preservedMcqExplanation: explanation }
    : { explanation, preservedEssayExplanation: explanation })

  return (
    <QuestionMediaBridge imageKey={question.imageKey} imageUrl={question.imageUrl}>
      <div className="teacher-exam-import__question-type" role="group" aria-label={`${namePrefix} loại câu`}>
        <button type="button" className={isMultipleChoice ? 'is-active' : ''} aria-pressed={isMultipleChoice} aria-label={`${namePrefix} trắc nghiệm`} onClick={() => changeType('MULTIPLE_CHOICE')}>Trắc nghiệm</button>
        <button type="button" className={isTrueFalse ? 'is-active' : ''} aria-pressed={isTrueFalse} aria-label={`${namePrefix} đúng sai`} onClick={() => changeType('TRUE_FALSE')}>Đúng/Sai</button>
        <button type="button" className={question.type === 'ESSAY' ? 'is-active' : ''} aria-pressed={question.type === 'ESSAY'} aria-label={`${namePrefix} tự luận`} onClick={() => changeType('ESSAY')}>Tự luận</button>
      </div>
      <div className="teacher-exam-import__rich-field">
        <span>Nội dung câu hỏi</span>
        <RichField label={`${namePrefix} nội dung câu hỏi`} value={question.content} onChange={(content) => change({ content })} />
      </div>
      <ExistingIllustration question={question} onRemove={() => change({ imageKey: null, imageUrl: null })} />
      {isMultipleChoice ? (
        <>
          <div className="teacher-exam-import__answer-mode">
            <strong>Kiểu đáp án</strong>
            <Radio.Group value={question.selectionMode} onChange={(event) => change({
              selectionMode: event.target.value,
              options: event.target.value === 'SINGLE'
                ? question.options.map((option) => ({ ...option, isCorrect: false }))
                : question.options,
            })}>
              <Radio value="SINGLE">Một đáp án</Radio>
              <Radio value="MULTIPLE">Nhiều đáp án</Radio>
            </Radio.Group>
          </div>
          <div className="teacher-exam-import__options">
            <strong>Lựa chọn và đáp án đúng</strong>
            {question.options.map((option, index) => (
              <div key={option.clientKey} className={`teacher-exam-import__option-block${option.isCorrect ? ' is-correct' : ''}`}>
                <div className={`teacher-exam-import__option-row${option.isCorrect ? ' is-correct' : ''}`}>
                  {question.selectionMode === 'MULTIPLE'
                    ? <Checkbox aria-label={`${namePrefix} đáp án đúng ${option.label || String.fromCharCode(65 + index)}`} checked={option.isCorrect} onChange={() => setCorrect(option.clientKey)} />
                    : <Radio aria-label={`${namePrefix} đáp án đúng ${option.label || String.fromCharCode(65 + index)}`} checked={option.isCorrect} onChange={() => setCorrect(option.clientKey)} />}
                  <span className="teacher-exam-import__option-letter">{option.label ?? String.fromCharCode(65 + index)}</span>
                  <RichField
                    compact
                    label={`${namePrefix} phương án ${option.label || String.fromCharCode(65 + index)}`}
                    value={option.content}
                    onChange={(content) => updateOptions(question.options.map((item) => item.clientKey === option.clientKey ? { ...item, content } : item))}
                  />
                  <Button type="text" danger icon={<DeleteOutlined />} aria-label={`${namePrefix} xóa phương án ${option.label || String.fromCharCode(65 + index)}`} disabled={question.options.length <= 2} onClick={() => updateOptions(question.options.filter((item) => item.clientKey !== option.clientKey))} />
                </div>
              </div>
            ))}
            <Button className="teacher-exam-import__add-option" icon={<PlusOutlined />} disabled={question.options.length >= 8} onClick={() => updateOptions([...question.options, createOption(question.questionId, question.options.length)])}>
              Thêm phương án
            </Button>
          </div>
        </>
      ) : null}
      {isTrueFalse ? (
        <div className="teacher-exam-import__options">
          <strong>Mệnh đề và khóa Đúng/Sai</strong>
          {question.options.map((option, index) => (
            <div key={option.clientKey} className="teacher-exam-import__option-block">
              <div className="teacher-exam-import__option-row teacher-exam-import__option-row--true-false">
                <span className="teacher-exam-import__option-letter">{statementLabel(index)}</span>
                <RichField
                  compact
                  label={`${namePrefix} mệnh đề ${statementLabel(index)}`}
                  value={option.content}
                  onChange={(content) => updateOptions(question.options.map((item) => item.clientKey === option.clientKey ? { ...item, content } : item))}
                />
                <Radio.Group
                  aria-label={`${namePrefix} khóa mệnh đề ${statementLabel(index)}`}
                  value={option.isCorrect ? 'true' : 'false'}
                  onChange={(event) => updateOptions(question.options.map((item) => item.clientKey === option.clientKey
                    ? { ...item, isCorrect: event.target.value === 'true' }
                    : item))}
                >
                  <Radio value="true">Đúng</Radio>
                  <Radio value="false">Sai</Radio>
                </Radio.Group>
                <Button type="text" danger icon={<DeleteOutlined />} aria-label={`${namePrefix} xóa mệnh đề ${statementLabel(index)}`} disabled={question.options.length <= 2} onClick={() => updateOptions(question.options.filter((item) => item.clientKey !== option.clientKey))} />
              </div>
            </div>
          ))}
          <Button className="teacher-exam-import__add-option" icon={<PlusOutlined />} disabled={question.options.length >= 8} onClick={() => updateOptions([...question.options, createStatement(question.questionId, question.options.length)])}>
            Thêm mệnh đề
          </Button>
        </div>
      ) : null}
      <div className="teacher-exam-import__rich-field">
        <span>{isMultipleChoice || isTrueFalse ? 'Lời giải' : 'Đáp án mẫu / gợi ý chấm'}</span>
        <RichField
          label={`${namePrefix} ${isMultipleChoice || isTrueFalse ? 'lời giải' : 'đáp án mẫu / gợi ý chấm'}`}
          value={question.explanation ?? ''}
          onChange={setExplanation}
        />
      </div>
    </QuestionMediaBridge>
  )
}

export function QuestionEditor({
  question,
  dirty = false,
  isSaving = false,
  errorMessage,
  hasConflict = false,
  onKeepMine,
  onTakeServer,
  onChange,
  onScoreChange,
  scoreMin = 0.1,
  scoreMax = 10,
  scoreDisabled = false,
  showSaveIndicator = false,
  showAiAssist = false,
  jobId,
  visualDirty = false,
  onRubricGeneratingChange,
  onAiRubricApplied,
  teacherReferenceContext,
  prepareTeacherReferenceContext,
  subjectId,
  gradeId,
  textbookSeriesId,
}: QuestionEditorProps) {
  const isMultipleChoice = question.type === 'MULTIPLE_CHOICE'
  const isTrueFalse = question.type === 'TRUE_FALSE'
  const [aiPrompt, setAiPrompt] = useState('')
  const [proposalDraft, setProposalDraft] = useState<AssignmentQuestionDraft | null>(null)
  const aiEdit = useQuestionAiEdit(jobId)
  const resetAiEdit = aiEdit.reset
  const resetAiEditRef = useRef(resetAiEdit)
  resetAiEditRef.current = resetAiEdit
  const questionRef = useRef(question)
  questionRef.current = question

  const effectiveRubric = useMemo(() => {
    if (question.rubric) return question.rubric
    if (question.explanation) {
      return normalizeRubricPayload({
        rubricId: `rubric-${question.questionId}`,
        assignmentId: jobId || '',
        questionId: question.questionId,
        finalAnswer: question.explanation,
        steps: [],
      })
    }
    return null
  }, [question.rubric, question.explanation, question.questionId, jobId])
  useEffect(() => {
    setAiPrompt('')
    setProposalDraft(null)
    resetAiEditRef.current()
  }, [question.questionId])
  useEffect(() => {
    if (!aiEdit.proposedQuestion) {
      setProposalDraft(null)
      return
    }
    setProposalDraft(applyProposedQuestion(questionRef.current, aiEdit.proposedQuestion))
  }, [aiEdit.proposedQuestion])
  // Always spread the latest question: async results (AI rubric) would otherwise write back the version/hash
  // they saw when they started.
  const change = (patch: Partial<AssignmentQuestionDraft>) => onChange({ ...questionRef.current, ...patch })

  const changeType = (type: AssignmentQuestionType) => {
    if (type === question.type) return
    if (type === 'ESSAY') {
      change({
        type,
        preservedMcqOptions: question.options,
        preservedMcqExplanation: question.explanation ?? '',
        options: [],
        explanation: question.preservedEssayExplanation,
      })
      return
    }
    const source = question.preservedMcqOptions.length >= 2
      ? question.preservedMcqOptions
      : Array.from({ length: 4 }, (_, index) => type === 'TRUE_FALSE'
        ? createStatement(question.questionId, index)
        : createOption(question.questionId, index))
    const options = source.map((option, index) => ({
      ...option,
      label: type === 'TRUE_FALSE' ? statementLabel(index) : String.fromCharCode(65 + index),
      orderIndex: index + 1,
    }))
    change({
      type,
      options,
      preservedMcqOptions: options,
      explanation: question.preservedMcqExplanation,
      preservedEssayExplanation: question.explanation ?? '',
      selectionMode: options.filter((option) => option.isCorrect).length > 1 ? 'MULTIPLE' : 'SINGLE',
    })
  }

  const changeSelectionMode = (selectionMode: AssignmentQuestionSelectionMode) => change({
    selectionMode,
    options: selectionMode === 'SINGLE'
      ? question.options.map((option) => ({ ...option, isCorrect: false }))
      : question.options,
  })

  const updateOptions = (options: AssignmentQuestionDraftOption[]) => {
    const normalized = options.map((option, index) => ({
      ...option,
      label: question.type === 'TRUE_FALSE' ? statementLabel(index) : String.fromCharCode(65 + index),
      orderIndex: index + 1,
    }))
    change({ options: normalized, preservedMcqOptions: normalized })
  }

  const setCorrect = (clientKey: string) => updateOptions(question.options.map((option) => question.selectionMode === 'MULTIPLE'
    ? option.clientKey === clientKey ? { ...option, isCorrect: !option.isCorrect } : option
    : { ...option, isCorrect: option.clientKey === clientKey }))

  const setExplanation = (explanation: string) => change(isMultipleChoice || isTrueFalse
    ? { explanation, preservedMcqExplanation: explanation }
    : { explanation, preservedEssayExplanation: explanation })

  const labeled = (label: ReactNode, field: ReactNode) => (
    <div className="teacher-exam-import__rich-field">
      <span>{label}</span>
      {field}
    </div>
  )

  return (
    <QuestionMediaBridge imageKey={question.imageKey} imageUrl={question.imageUrl}>
    <div className="teacher-exam-import__editor">
      <header className="teacher-exam-import__question-card-header">
        <strong>Câu {question.orderIndex}</strong>
        <div className="teacher-exam-import__question-type" role="group" aria-label={`Loại câu ${question.orderIndex}`}>
          <button type="button" className={isMultipleChoice ? 'is-active' : ''} aria-pressed={isMultipleChoice} onClick={() => changeType('MULTIPLE_CHOICE')}>Trắc nghiệm</button>
          <button type="button" className={isTrueFalse ? 'is-active' : ''} aria-pressed={isTrueFalse} onClick={() => changeType('TRUE_FALSE')}>Đúng/Sai</button>
          <button type="button" className={question.type === 'ESSAY' ? 'is-active' : ''} aria-pressed={question.type === 'ESSAY'} onClick={() => changeType('ESSAY')}>Tự luận</button>
        </div>
        <label className="teacher-exam-import__score">
          <span>Điểm</span>
          <InputNumber aria-label={`Điểm câu ${question.orderIndex}`} min={scoreMin} max={scoreMax} step={0.1} precision={1} disabled={scoreDisabled} value={question.score} onChange={(score) => {
            if (typeof score === 'number') (onScoreChange ?? ((value) => change({ score: value })))(score)
          }} />
        </label>
        {showSaveIndicator ? <EditorSaveIndicator dirty={dirty} saving={isSaving} /> : null}
      </header>
      {textbookSeriesId ? (
        <QuestionTagEditor
          question={question}
          subjectId={subjectId}
          gradeId={gradeId}
          textbookSeriesId={textbookSeriesId}
          onChange={onChange}
        />
      ) : (
        <QuestionTagSummary
          chapterName={question.chapterName}
          lessonName={question.lessonName}
          cognitiveLevel={question.cognitiveLevel}
        />
      )}

      {jobId ? <StemVisualReviewContainer jobId={jobId} questionId={question.questionId}
        revision={question.questionVersion} dirty={visualDirty}
        hasExistingImage={Boolean(question.imageUrl || question.imageKey || containsMarkdownImage(question.content))}>
        {({ toolbar, content }) => labeled('Nội dung câu hỏi',
          <RichField label="Nội dung câu hỏi" value={question.content}
            onChange={(value) => change({ content: value })} toolbarExtra={toolbar} contentBelow={content} />)}
      </StemVisualReviewContainer> : labeled('Nội dung câu hỏi',
        <RichField label="Nội dung câu hỏi" value={question.content}
          onChange={(value) => change({ content: value })} />)}

      <ExistingIllustration question={question} onRemove={() => change({ imageKey: null, imageUrl: null })} />

      {isMultipleChoice ? (
        <>
          <div className="teacher-exam-import__answer-mode">
            <strong>Kiểu đáp án</strong>
            <Radio.Group value={question.selectionMode} onChange={(event) => changeSelectionMode(event.target.value)}>
              <Radio value="SINGLE">Một đáp án</Radio>
              <Radio value="MULTIPLE">Nhiều đáp án</Radio>
            </Radio.Group>
          </div>
          <div className="teacher-exam-import__options">
            <strong>Lựa chọn và đáp án đúng</strong>
            {question.options.map((option, index) => (
              <div key={option.clientKey} className={`teacher-exam-import__option-block${option.isCorrect ? ' is-correct' : ''}`}>
                <div className={`teacher-exam-import__option-row${option.isCorrect ? ' is-correct' : ''}`}>
                  {question.selectionMode === 'MULTIPLE'
                    ? <Checkbox aria-label={`Đáp án đúng ${option.label || String.fromCharCode(65 + index)}`} checked={option.isCorrect} onChange={() => setCorrect(option.clientKey)} />
                    : <Radio aria-label={`Đáp án đúng ${option.label || String.fromCharCode(65 + index)}`} checked={option.isCorrect} onChange={() => setCorrect(option.clientKey)} />}
                  <span className="teacher-exam-import__option-letter">{option.label ?? String.fromCharCode(65 + index)}</span>
                  <RichField
                    compact
                    label={`Phương án ${option.label || String.fromCharCode(65 + index)}`}
                    value={option.content}
                    onChange={(content) => updateOptions(question.options.map((item) => item.clientKey === option.clientKey ? { ...item, content } : item))}
                  />
                  <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Xóa phương án ${option.label || String.fromCharCode(65 + index)}`} disabled={question.options.length <= 2} onClick={() => updateOptions(question.options.filter((item) => item.clientKey !== option.clientKey))} />
                </div>
              </div>
            ))}
            <Button className="teacher-exam-import__add-option" icon={<PlusOutlined />} disabled={question.options.length >= 8} onClick={() => updateOptions([...question.options, createOption(question.questionId, question.options.length)])}>
              Thêm phương án
            </Button>
          </div>
        </>
      ) : null}

      {isTrueFalse ? (
        <div className="teacher-exam-import__options">
          <strong>Mệnh đề và khóa Đúng/Sai</strong>
          {question.options.map((option, index) => (
            <div key={option.clientKey} className="teacher-exam-import__option-block">
              <div className="teacher-exam-import__option-row teacher-exam-import__option-row--true-false">
                <span className="teacher-exam-import__option-letter">{statementLabel(index)}</span>
                <RichField
                  compact
                  label={`Mệnh đề ${statementLabel(index)}`}
                  value={option.content}
                  onChange={(content) => updateOptions(question.options.map((item) => item.clientKey === option.clientKey ? { ...item, content } : item))}
                />
                <Radio.Group
                  aria-label={`Khóa mệnh đề ${statementLabel(index)}`}
                  value={option.isCorrect ? 'true' : 'false'}
                  onChange={(event) => updateOptions(question.options.map((item) => item.clientKey === option.clientKey
                    ? { ...item, isCorrect: event.target.value === 'true' }
                    : item))}
                >
                  <Radio value="true">Đúng</Radio>
                  <Radio value="false">Sai</Radio>
                </Radio.Group>
                <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Xóa mệnh đề ${statementLabel(index)}`} disabled={question.options.length <= 2} onClick={() => updateOptions(question.options.filter((item) => item.clientKey !== option.clientKey))} />
              </div>
            </div>
          ))}
          <Button className="teacher-exam-import__add-option" icon={<PlusOutlined />} disabled={question.options.length >= 8} onClick={() => updateOptions([...question.options, createStatement(question.questionId, question.options.length)])}>
            Thêm mệnh đề
          </Button>
        </div>
      ) : null}

      {isMultipleChoice || isTrueFalse ? (
        labeled(
          'Lời giải',
          <RichField
            label="Lời giải"
            value={question.explanation ?? ''}
            onChange={setExplanation}
          />,
        )
      ) : (
        <div className="teacher-exam-import__rubric-section">
          <RubricEditor
            teacherReferenceContext={teacherReferenceContext}
            prepareTeacherReferenceContext={prepareTeacherReferenceContext}
            onGenerationStateChange={onRubricGeneratingChange}
            onAiRubricApplied={onAiRubricApplied}
            assignmentId=""
            questionId={question.questionId}
            questionContent={question.content}
            maxScore={question.score}
            initialRubric={effectiveRubric}
            onRubricChange={(rubric) => {
              // Editing steps/points only changes the rubric. The sample answer is rewritten solely when the
              // rubric's final answer itself changed, so a plain barem edit never touches the question text.
              const previousFinalAnswer = effectiveRubric?.finalAnswer ?? ''
              const finalAnswerChanged = (rubric.finalAnswer ?? '') !== previousFinalAnswer
              change(finalAnswerChanged
                ? {
                  rubric,
                  explanation: rubric.finalAnswer ?? '',
                  preservedEssayExplanation: rubric.finalAnswer ?? '',
                }
                : { rubric })
            }}
            onFinalAnswerChange={(finalAnswer) =>
              change({
                explanation: finalAnswer,
                preservedEssayExplanation: finalAnswer,
                rubric: question.rubric
                  ? { ...question.rubric, finalAnswer }
                  : normalizeRubricPayload({
                      rubricId: `rubric-${question.questionId}`,
                      assignmentId: jobId || '',
                      questionId: question.questionId,
                      finalAnswer,
                      steps: [],
                    }),
              })
            }
            isReadOnly={false}
            autosave
            finalAnswerLabel="Đáp án mẫu / gợi ý chấm"
          />
        </div>
      )}

      {showAiAssist ? (
        <section className="teacher-exam-import__ai-prompt" aria-label="Sửa câu hỏi bằng AI">
          <strong>Sửa bằng AI</strong>
          <p>Mô tả cách bạn muốn chỉnh câu này. AI đề xuất một bản có thể sửa tay — Áp dụng mới ghi vào câu đang soạn.</p>
          <div className="teacher-exam-import__ai-chips" role="group" aria-label="Gợi ý chỉnh bằng AI">
            {AI_CHIPS.map((chip) => (
              <Button
                key={chip.label}
                size="small"
                disabled={aiEdit.pending}
                onClick={() => setAiPrompt(chip.prompt)}
              >
                {chip.label}
              </Button>
            ))}
          </div>
          <div className="teacher-exam-import__ai-prompt-row">
            <Input.TextArea
              aria-label="Prompt sửa câu hỏi"
              value={aiPrompt}
              autoSize={{ minRows: 2 }}
              placeholder="Ví dụ: rút gọn đề, sửa công thức, đổi thành câu tự luận…"
              onChange={(event) => setAiPrompt(event.target.value)}
            />
            <Button
              type="primary"
              icon={<SendOutlined />}
              aria-label="Gửi cho AI"
              loading={aiEdit.pending}
              disabled={!aiPrompt.trim() || aiEdit.pending}
              onClick={() => {
                const snapshot = assignmentDraftToUpdateInput(question)
                void aiEdit.request(question.questionId, {
                  prompt: aiPrompt.trim(),
                  content: snapshot.content,
                  questionType: snapshot.questionType,
                  explanation: snapshot.explanation ?? null,
                  choices: snapshot.options.map((option) => ({
                    optionId: option.optionId,
                    content: option.content,
                    isCorrect: Boolean(option.isCorrect),
                    orderIndex: option.orderIndex ?? 0,
                    label: option.label,
                  })),
                })
              }}
            >
              Gửi
            </Button>
          </div>
          {aiEdit.errorMessage ? <Alert type="error" showIcon title={aiEdit.errorMessage} /> : null}
          {aiEdit.warning ? <Alert type="warning" showIcon title={aiEdit.warning} /> : null}
          {proposalDraft ? (
            <div className="teacher-exam-import__ai-proposal">
              <strong>Bản đề xuất — sửa tay rồi Áp dụng</strong>
              <QuestionDraftFields namePrefix="Đề xuất" question={proposalDraft} onChange={setProposalDraft} />
              <div className="teacher-exam-import__ai-proposal-actions">
                <Button onClick={() => { aiEdit.reset(); setProposalDraft(null) }}>Giữ bản cũ</Button>
                <Button
                  type="primary"
                  onClick={() => {
                    onChange(proposalDraft)
                    aiEdit.reset()
                    setProposalDraft(null)
                    setAiPrompt('')
                  }}
                >
                  Áp dụng
                </Button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {hasConflict ? (
        <Alert
          type="warning"
          showIcon
          title={errorMessage ?? 'Câu hỏi này vừa được cập nhật ở nơi khác.'}
          description="Chọn bản muốn giữ: bản của bạn sẽ ghi đè bản trên máy chủ, hoặc tải bản mới nhất và bỏ chỉnh sửa chưa lưu."
          action={(
            <>
              <Button size="small" type="primary" onClick={onKeepMine}>Giữ bản của tôi</Button>
              <Button size="small" onClick={onTakeServer} style={{ marginLeft: 8 }}>Tải bản mới nhất</Button>
            </>
          )}
        />
      ) : errorMessage ? <Alert type="error" showIcon title={errorMessage} /> : null}
    </div>
    </QuestionMediaBridge>
  )
}
