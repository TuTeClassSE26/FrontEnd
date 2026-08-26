import type { AssignmentQuestionOption } from '@/features/assignments/types/assignmentQuestion.types'

export function AnswerField({ option, selected, onSelect }: { option: AssignmentQuestionOption; selected: boolean; onSelect: () => void }) {
  return <button type="button" className={`attempt-answer${selected ? ' is-selected' : ''}`} onClick={onSelect}><span>{option.label}</span><strong>{option.content}</strong>{selected && <i>✓</i>}</button>
}
