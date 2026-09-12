import { describe, expect, it } from 'vitest'
import { findErasableAnnotation } from '@/features/grading/utils/annotationGeometry'
import type { ImageAnnotation } from '@/features/grading/types/submissionAnnotation.types'

const size = { width: 1000, height: 1000 }

describe('annotationGeometry eraser hit-test', () => {
  it('deletes a thin stroke when clicking near it', () => {
    const stroke: ImageAnnotation = {
      id: 's1',
      type: 'stroke',
      tool: 'pen',
      color: '#e34d42',
      width: 0.0045,
      points: [{ x: 0.1, y: 0.5 }, { x: 0.9, y: 0.5 }],
    }
    expect(findErasableAnnotation([stroke], { x: 0.5, y: 0.51 }, size)?.id).toBe('s1')
    expect(findErasableAnnotation([stroke], { x: 0.5, y: 0.8 }, size)).toBeNull()
  })

  it('hits rectangles and ellipses inside the shape', () => {
    const rect: ImageAnnotation = { id: 'r1', type: 'shape', shape: 'rect', x1: 0.2, y1: 0.2, x2: 0.4, y2: 0.4, color: '#000', width: 0.0045 }
    const ellipse: ImageAnnotation = { id: 'e1', type: 'shape', shape: 'ellipse', x1: 0.6, y1: 0.6, x2: 0.9, y2: 0.9, color: '#000', width: 0.0045 }
    expect(findErasableAnnotation([rect, ellipse], { x: 0.3, y: 0.3 }, size)?.id).toBe('r1')
    expect(findErasableAnnotation([rect, ellipse], { x: 0.75, y: 0.75 }, size)?.id).toBe('e1')
  })
})
