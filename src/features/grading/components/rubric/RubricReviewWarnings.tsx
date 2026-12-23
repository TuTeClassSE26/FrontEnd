import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { Alert } from 'antd'

interface RubricReviewWarningsProps {
  warnings?: string[]
}

/**
 * Doubts the AI self-check still had after correcting a generated draft (a calculation that does not add up,
 * a final answer that disagrees with the last step...). The draft is kept so the teacher can fix it instead of
 * getting nothing; these lines say where to look before confirming it.
 */
export function RubricReviewWarnings({ warnings }: RubricReviewWarningsProps) {
  const visibleWarnings=(warnings??[]).filter(w => w.trim()!=='')
  if(visibleWarnings.length===0) return null

  return (
    <Alert
      className="rubric-review-warnings"
      type="warning"
      showIcon
      message="AI tự kiểm tra còn nghi ngờ ở barem này, hãy xem lại trước khi chốt"
      description={(
        <ul className="rubric-review-warnings-list">
          {visibleWarnings.map((warning, index) => <li key={index}><AssignmentRichContent content={warning} /></li>)}
        </ul>
      )}
    />
  )
}
