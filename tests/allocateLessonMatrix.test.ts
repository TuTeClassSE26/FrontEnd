import { describe, expect, it } from 'vitest'
import { matrixLevelTotal, matrixTypeTotal } from '@/features/assignments/components/teacher/ai-generate/AssignmentMatrixTable'
import { allocateLessons, countsForQuota } from '@/features/assignments/components/teacher/ai-generate/allocateLessonMatrix'

const ratios = {
  recognize: 30,
  understand: 40,
  apply: 30,
  mcq: 50,
  trueFalse: 30,
  essay: 20,
}

describe('allocateLessons', () => {
  it('splits 10 questions across 3 lessons and keeps each knowledge node balanced', () => {
    const result = allocateLessons(
      [
        { lessonId: 'bai-1', knowledgeNodeIds: ['k1', 'k2'] },
        { lessonId: 'bai-2', knowledgeNodeIds: ['k3'] },
        { lessonId: 'bai-3', knowledgeNodeIds: ['k4', 'k5', 'k6'] },
      ],
      10,
      ratios,
    )

    expect(result.map((lesson) => lesson.quota)).toEqual([4, 3, 3])
    expect(result[0].counts).toEqual(countsForQuota(4, ratios))
    expect(result[0].counts).toEqual({ recognize: 1, understand: 2, apply: 1, mcq: 2, trueFalse: 1, essay: 1 })
    expect(result[1].counts).toEqual({ recognize: 1, understand: 1, apply: 1, mcq: 1, trueFalse: 1, essay: 1 })

    for (const lesson of result) {
      expect(matrixLevelTotal(lesson.counts)).toBe(lesson.quota)
      expect(matrixTypeTotal(lesson.counts)).toBe(lesson.quota)
      const nodeQuestions = lesson.nodes.reduce((sum, node) => sum + matrixTypeTotal(node.counts), 0)
      expect(nodeQuestions).toBe(lesson.quota)
      for (const node of lesson.nodes) {
        expect(matrixLevelTotal(node.counts)).toBe(matrixTypeTotal(node.counts))
      }
    }
  })

  it('omits a lesson when there are fewer questions than lessons', () => {
    const result = allocateLessons(
      [
        { lessonId: 'bai-1', knowledgeNodeIds: ['k1'] },
        { lessonId: 'bai-2', knowledgeNodeIds: ['k2'] },
      ],
      1,
      ratios,
    )

    expect(result.map((lesson) => lesson.quota)).toEqual([1, 0])
    expect(result[1].nodes).toEqual([])
    expect(matrixLevelTotal(result[0].counts)).toBe(1)
    expect(matrixTypeTotal(result[0].counts)).toBe(1)
  })
})
