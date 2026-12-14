import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'
import { ExclamationCircleOutlined } from '@ant-design/icons'
import { Collapse } from 'antd'

interface CommonPitfallsPanelProps {
  pitfalls: string[]
}

/**
 * Collapsed list of common student mistakes. AI fills it when generating the rubric and the grader reads it
 * to look closely at error-prone steps, so the teacher only reviews it; there is nothing to fill in.
 */
export function CommonPitfallsPanel({ pitfalls }: CommonPitfallsPanelProps) {
  const visiblePitfalls=pitfalls.filter(p => p.trim()!=='')
  if(visiblePitfalls.length===0) return null

  return (
    <div className="rubric-pitfalls" aria-label="Lỗi hay gặp của học sinh">
      <Collapse
        ghost
        size="small"
        items={[{
          key: 'pitfalls',
          label: (
            <span className="rubric-pitfalls-title">
              <ExclamationCircleOutlined style={{ marginRight: 6 }} />
              Lỗi hay gặp của học sinh ({visiblePitfalls.length})
            </span>
          ),
          children: (
            <div className="rubric-pitfalls-body">
              <div className="rubric-pitfalls-hint">AI soi kỹ các lỗi này khi chấm và nêu tên lỗi trong nhận xét.</div>
              <ul className="rubric-pitfalls-list">
                {visiblePitfalls.map((pitfall, index) => <li key={index}><AssignmentRichContent content={pitfall} /></li>)}
              </ul>
            </div>
          ),
        }]}
      />
    </div>
  )
}
