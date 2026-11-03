import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Select } from 'antd'
import type { ReactNode } from 'react'
import { curriculumApi } from '@/features/curriculum/curriculum.api'
import type { AssignmentQuestionDraft } from '../../../types/assignmentQuestion.types'

const LEVELS = [
  { value: 'Recognize', label: 'Nhận biết' },
  { value: 'Understand', label: 'Thông hiểu' },
  { value: 'Apply', label: 'Vận dụng' },
] as const

const SOURCE_LABEL: Record<string, string> = {
  Matrix: 'Ma trận',
  AiSuggested: 'Gợi ý AI',
  Teacher: 'Giáo viên',
}

function shownTag(value?: string | null) {
  const text = value?.trim()
  return text ? text : 'null'
}

function shownRequirement(lessonName: string, knowledge: { name: string; requirement: string | null }) {
  const requirement = knowledge.requirement?.trim()
  if (requirement) return requirement
  const name = knowledge.name.trim()
  if (!name || name === lessonName.trim()) return null
  return name
}

export function QuestionTagSummary(props: {
  chapterName?: string | null
  lessonName?: string | null
  requirement?: string | null
  cognitiveLevel?: string | null
  requirementLevel?: string | null
  requirementControl?: ReactNode
  levelControl?: ReactNode
  source?: string | null
}) {
  const level = props.requirementLevel === 'ApplyHigh' && props.cognitiveLevel === 'Apply'
    ? 'Vận dụng cao'
    : LEVELS.find((item) => item.value === props.cognitiveLevel)?.label
  return (
    <dl className="teacher-exam-import__tag-summary">
      <div><dt>Chương</dt><dd>{shownTag(props.chapterName)}</dd></div>
      <div><dt>Bài</dt><dd>{shownTag(props.lessonName)}</dd></div>
      <div><dt className={props.requirementControl ? 'is-control' : undefined}>Yêu cầu cần đạt</dt><dd>{props.requirementControl ?? shownTag(props.requirement)}</dd></div>
      <div><dt className={props.levelControl ? 'is-control' : undefined}>Độ khó</dt><dd>{props.levelControl ?? shownTag(level)}</dd></div>
      {props.source ? <div><dt>Nguồn</dt><dd>{props.source}</dd></div> : null}
    </dl>
  )
}

interface QuestionTagEditorProps {
  question: AssignmentQuestionDraft
  subjectId?: string
  gradeId?: string
  textbookSeriesId?: string | null
  onChange: (question: AssignmentQuestionDraft) => void
}

export function QuestionTagEditor(props: QuestionTagEditorProps) {
  const enabled = Boolean(props.subjectId && props.gradeId && props.textbookSeriesId)
  const treeQuery = useQuery({
    queryKey: ['curriculum-tree', props.subjectId, props.gradeId, props.textbookSeriesId],
    queryFn: () => curriculumApi.getTree(props.subjectId!, props.gradeId!, props.textbookSeriesId!),
    enabled,
  })
  const options = (treeQuery.data?.chapters ?? []).flatMap((chapter) =>
    chapter.lessons.flatMap((lesson) =>
      lesson.knowledge.map((knowledge) => ({
        value: knowledge.nodeId,
        label: `${chapter.name} / ${lesson.name} / ${knowledge.name}`,
        chapter,
        lesson,
        knowledge,
      }))))

  const selected = options.find((item) => item.value === props.question.curriculumNodeId)

  const selectKnowledge = (nodeId: string) => {
    const selected = options.find((item) => item.value === nodeId)
    if (!selected) return
    props.onChange({
      ...props.question,
      curriculumNodeId: selected.knowledge.nodeId,
      chapterNodeId: selected.chapter.nodeId,
      chapterName: selected.chapter.name,
      lessonNodeId: selected.lesson.nodeId,
      lessonName: selected.lesson.name,
      knowledgeName: selected.knowledge.name,
      tagSource: 'Teacher',
      tagConfidence: null,
      tagConfirmed: Boolean(props.question.cognitiveLevel),
    })
  }

  const confirmTags = () => {
    if (!props.question.curriculumNodeId || !props.question.cognitiveLevel) return
    props.onChange({
      ...props.question,
      tagSource: 'Teacher',
      tagConfidence: null,
      tagConfirmed: true,
    })
  }

  const selectLevel = (level: AssignmentQuestionDraft['cognitiveLevel']) => {
    props.onChange({
      ...props.question,
      cognitiveLevel: level,
      tagSource: props.question.curriculumNodeId ? 'Teacher' : props.question.tagSource,
      tagConfidence: props.question.curriculumNodeId ? null : props.question.tagConfidence,
      tagConfirmed: Boolean(props.question.curriculumNodeId && level),
    })
  }

  const requirementLevel = selected?.knowledge.requirementLevel
  const knowledgeOptions = options.map((item) => ({
    value: item.value,
    label: shownRequirement(item.lesson.name, item.knowledge) ?? item.knowledge.name,
    menuLabel: item.label,
  }))
  if (props.question.curriculumNodeId && !knowledgeOptions.some((item) => item.value === props.question.curriculumNodeId)) {
    knowledgeOptions.unshift({
      value: props.question.curriculumNodeId,
      label: props.question.knowledgeName?.trim() || 'Đang tải',
      menuLabel: props.question.knowledgeName?.trim() || 'Đang tải',
    })
  }

  return (
    <div className="teacher-exam-import__question-tags">
      <QuestionTagSummary
        chapterName={selected?.chapter.name ?? props.question.chapterName}
        lessonName={selected?.lesson.name ?? props.question.lessonName}
        requirement={selected ? shownRequirement(selected.lesson.name, selected.knowledge) : null}
        cognitiveLevel={props.question.cognitiveLevel}
        requirementLevel={requirementLevel}
        source={props.question.tagSource ? (SOURCE_LABEL[props.question.tagSource] ?? props.question.tagSource) : null}
        requirementControl={(
          <Select
            showSearch
            aria-label="Yêu cầu cần đạt"
            loading={treeQuery.isLoading}
            disabled={!enabled}
            value={props.question.curriculumNodeId ?? undefined}
            placeholder={enabled ? 'Chọn yêu cầu cần đạt' : 'Đề chưa có bộ sách'}
            options={knowledgeOptions}
            optionRender={(option) => option.data.menuLabel}
            filterOption={(input, option) => `${option?.label ?? ''} ${option?.menuLabel ?? ''}`
              .toLocaleLowerCase('vi')
              .includes(input.trim().toLocaleLowerCase('vi'))}
            classNames={{ popup: { root: 'teacher-exam-import__tag-select-popup' } }}
            onChange={selectKnowledge}
          />
        )}
        levelControl={(
          <Select
            aria-label="Độ khó"
            disabled={!enabled}
            value={props.question.cognitiveLevel ?? undefined}
            placeholder="Chọn độ khó"
            options={LEVELS.map((item) => ({ value: item.value, label: item.label }))}
            labelRender={(option) => option.value === 'Apply' && requirementLevel === 'ApplyHigh' ? 'Vận dụng cao' : option.label}
            onChange={selectLevel}
          />
        )}
      />
      {props.question.curriculumNodeId && props.question.tagConfirmed !== true && (
        <Alert
          type="warning"
          showIcon
          message="Cần xác nhận chương, bài, kiến thức và mức độ."
          action={props.question.cognitiveLevel ? <Button size="small" onClick={confirmTags}>Xác nhận</Button> : undefined}
        />
      )}
    </div>
  )
}
