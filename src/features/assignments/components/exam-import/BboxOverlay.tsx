import type { NormalizedBbox } from '../../types/examImport.types'
import { bboxToPercentStyle } from '../../utils/bbox.utils'

export function BboxOverlay({ bbox }: { bbox: NormalizedBbox }) {
  return <span className="teacher-exam-import__bbox" style={bboxToPercentStyle(bbox)} aria-hidden="true" />
}

