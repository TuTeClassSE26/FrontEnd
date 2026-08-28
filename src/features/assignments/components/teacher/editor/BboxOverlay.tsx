import type { AssignmentSourceBbox } from '../../../types/assignmentReview.types'
import { bboxToPercentStyle } from '../../../utils/bbox.utils'

export interface BboxOverlayItem {
  id: string
  bbox: AssignmentSourceBbox
  severity?: 'INFO' | 'WARNING' | 'ERROR'
  label?: string
}

export function BboxOverlay({ items }: { items: BboxOverlayItem[] }) {
  return <div className="teacher-exam-import__bbox-layer" aria-label="Vùng nguồn của câu hỏi">
    {items.map((item) => <span
      key={item.id}
      className={`teacher-exam-import__bbox is-${(item.severity ?? 'INFO').toLowerCase()}`}
      style={bboxToPercentStyle(item.bbox)}
      title={item.label}
    />)}
  </div>
}
