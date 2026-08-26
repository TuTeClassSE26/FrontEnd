import type { CSSProperties } from 'react'
import type { NormalizedBbox } from '../types/assignmentQuestion.types'

const clamp = (value: number) => Math.min(1, Math.max(0, value))

export function bboxToPercentStyle(bbox: NormalizedBbox): CSSProperties {
  return {
    left: `${clamp(bbox.x) * 100}%`,
    top: `${clamp(bbox.y) * 100}%`,
    width: `${clamp(bbox.width) * 100}%`,
    height: `${clamp(bbox.height) * 100}%`,
  }
}
