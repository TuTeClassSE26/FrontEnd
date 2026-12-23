import type { ImageAnnotation, ShapeAnnotation, StrokeAnnotation, SubmissionAnnotation } from '../types/submissionAnnotation.types'

export const ERASER_RADIUS_PX = 16

type Point = { x: number; y: number }
type Size = { width: number; height: number }

function toPixel(point: Point, size: Size): Point {
  return { x: point.x * size.width, y: point.y * size.height }
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function pointToSegmentDistance(point: Point, start: Point, end: Point) {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const length = dx * dx + dy * dy
  if (length === 0) return distance(point, start)
  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / length))
  return distance(point, { x: start.x + t * dx, y: start.y + t * dy })
}

function strokeDistancePx(item: StrokeAnnotation, pointer: Point, size: Size) {
  const pixel = toPixel(pointer, size)
  const points = item.points.map(point => toPixel(point, size))
  let min = Number.POSITIVE_INFINITY
  for (let index = 1; index < points.length; index += 1) {
    min = Math.min(min, pointToSegmentDistance(pixel, points[index - 1], points[index]))
  }
  return min
}

function shapeDistancePx(item: ShapeAnnotation, pointer: Point, size: Size) {
  const pixel = toPixel(pointer, size)
  const start = toPixel({ x: item.x1, y: item.y1 }, size)
  const end = toPixel({ x: item.x2, y: item.y2 }, size)
  if (item.shape === 'line') return pointToSegmentDistance(pixel, start, end)

  const left = Math.min(start.x, end.x)
  const top = Math.min(start.y, end.y)
  const right = Math.max(start.x, end.x)
  const bottom = Math.max(start.y, end.y)
  const inside = pixel.x >= left && pixel.x <= right && pixel.y >= top && pixel.y <= bottom

  if (item.shape === 'rect') {
    if (inside) return 0
    const x = Math.max(left, Math.min(pixel.x, right))
    const y = Math.max(top, Math.min(pixel.y, bottom))
    return distance(pixel, { x, y })
  }

  const cx = (left + right) / 2
  const cy = (top + bottom) / 2
  const rx = Math.max(1, (right - left) / 2)
  const ry = Math.max(1, (bottom - top) / 2)
  const nx = (pixel.x - cx) / rx
  const ny = (pixel.y - cy) / ry
  const norm = Math.hypot(nx, ny)
  if (norm <= 1) return 0
  return Math.hypot((pixel.x - cx) * (1 - 1 / norm), (pixel.y - cy) * (1 - 1 / norm))
}

function noteDistancePx(item: Extract<SubmissionAnnotation, { type: 'note' }>, pointer: Point, size: Size) {
  const left = item.x * size.width
  const top = item.y * size.height
  const right = left + size.width * 0.22
  const bottom = top + size.height * 0.078
  const pixel = toPixel(pointer, size)
  if (pixel.x >= left && pixel.x <= right && pixel.y >= top && pixel.y <= bottom) return 0
  const x = Math.max(left, Math.min(pixel.x, right))
  const y = Math.max(top, Math.min(pixel.y, bottom))
  return distance(pixel, { x, y })
}

export function annotationDistancePx(item: ImageAnnotation, pointer: Point, size: Size) {
  if (item.type === 'stroke') return strokeDistancePx(item, pointer, size)
  if (item.type === 'shape') return shapeDistancePx(item, pointer, size)
  return noteDistancePx(item, pointer, size)
}

export function findErasableAnnotation(items: ImageAnnotation[], pointer: Point, size: Size, radiusPx = ERASER_RADIUS_PX) {
  let closest: ImageAnnotation | null = null
  let closestDistance = radiusPx
  for (const item of items) {
    const next = annotationDistancePx(item, pointer, size)
    if (next <= closestDistance) {
      closest = item
      closestDistance = next
    }
  }
  return closest
}

export function isImageAnnotation(item: SubmissionAnnotation): item is ImageAnnotation {
  return item.type === 'stroke' || item.type === 'shape' || item.type === 'note'
}
