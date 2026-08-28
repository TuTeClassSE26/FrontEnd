import type { AssignmentSourceBbox } from '../types/assignmentReview.types'

export function isNormalizedBbox(value: unknown): value is AssignmentSourceBbox {
  if (!value || typeof value !== 'object') return false
  const bbox = value as Record<string, unknown>
  const coordinates = [bbox.x, bbox.y, bbox.width, bbox.height]
  if (!coordinates.every((coordinate) => typeof coordinate === 'number' && Number.isFinite(coordinate))) return false
  const { x, y, width, height } = bbox as unknown as AssignmentSourceBbox
  return x >= 0 && y >= 0 && width > 0 && height > 0 && x + width <= 1 && y + height <= 1
}

export function bboxToPercentStyle(bbox: AssignmentSourceBbox) {
  return {
    left: `${bbox.x * 100}%`,
    top: `${bbox.y * 100}%`,
    width: `${bbox.width * 100}%`,
    height: `${bbox.height * 100}%`,
  }
}
