import { describe, expect, it } from 'vitest'
import { matrixLevelTotal, matrixTypeTotal } from '@/features/assignments/components/teacher/ai-generate/AssignmentMatrixTable'
import { allocateLessons, spreadLessonCounts, splitAcrossChapters, splitQuotas } from '@/features/assignments/components/teacher/ai-generate/allocateLessonMatrix'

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
    expect(result.reduce((sum, lesson) => sum + lesson.counts.recognize, 0)).toBe(3)
    expect(result.reduce((sum, lesson) => sum + lesson.counts.understand, 0)).toBe(4)
    expect(result.reduce((sum, lesson) => sum + lesson.counts.apply, 0)).toBe(3)
    expect(result.reduce((sum, lesson) => sum + lesson.counts.mcq, 0)).toBe(5)
    expect(result.reduce((sum, lesson) => sum + lesson.counts.trueFalse, 0)).toBe(3)
    expect(result.reduce((sum, lesson) => sum + lesson.counts.essay, 0)).toBe(2)
    expect(result[0].counts).toEqual({ recognize: 1, understand: 2, apply: 1, applyHigh: 0, mcq: 2, trueFalse: 1, essay: 1 })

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

  it('keeps the whole-exam mix when many lessons share a small paper', () => {
    const result = allocateLessons(
      Array.from({ length: 7 }, (_, index) => ({
        lessonId: `bai-${index + 1}`,
        knowledgeNodeIds: [`k${index + 1}`],
      })),
      9,
      { recognize: 4, understand: 3, apply: 2, mcq: 3, trueFalse: 6, essay: 0 },
    )

    expect(result.map((lesson) => lesson.quota)).toEqual([2, 2, 1, 1, 1, 1, 1])
    expect(result.map((lesson) => matrixLevelTotal(lesson.counts))).toEqual([2, 2, 1, 1, 1, 1, 1])
    expect(result.reduce((sum, lesson) => sum + lesson.counts.recognize, 0)).toBe(4)
    expect(result.reduce((sum, lesson) => sum + lesson.counts.understand, 0)).toBe(3)
    expect(result.reduce((sum, lesson) => sum + lesson.counts.apply, 0)).toBe(2)
    expect(result.reduce((sum, lesson) => sum + lesson.counts.mcq, 0)).toBe(3)
    expect(result.reduce((sum, lesson) => sum + lesson.counts.trueFalse, 0)).toBe(6)
    expect(result.reduce((sum, lesson) => sum + lesson.counts.essay, 0)).toBe(0)
    for (const lesson of result) {
      expect(matrixLevelTotal(lesson.counts)).toBe(matrixTypeTotal(lesson.counts))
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

  it('puts a vận dụng-only lesson in the vận dụng column', () => {
    const result = allocateLessons(
      [
        { lessonId: 'bai-5', knowledgeNodeIds: ['nb', 'vd'], requirementLevels: ['Recognize', 'Apply'] },
        { lessonId: 'bai-6', knowledgeNodeIds: ['th', 'vd2'], requirementLevels: ['Understand', 'Apply'] },
        { lessonId: 'bai-8', knowledgeNodeIds: ['vd3'], requirementLevels: ['Apply'] },
        { lessonId: 'bai-9', knowledgeNodeIds: ['vd4'], requirementLevels: ['Apply'] },
        { lessonId: 'bai-10', knowledgeNodeIds: ['th2'], requirementLevels: ['Understand'] },
        { lessonId: 'bai-11', knowledgeNodeIds: ['vd5'], requirementLevels: ['Apply'] },
      ],
      8,
      { recognize: 40, understand: 30, apply: 30, mcq: 50, trueFalse: 30, essay: 20 },
    )

    const byId = Object.fromEntries(result.map((lesson) => [lesson.lessonId, lesson.counts]))
    expect(byId['bai-8']).toMatchObject({ recognize: 0, understand: 0, apply: 1 })
    expect(byId['bai-9']).toMatchObject({ recognize: 0, understand: 0, apply: 1 })
    expect(byId['bai-11']).toMatchObject({ recognize: 0, understand: 0, apply: 1 })
    expect(byId['bai-10']).toMatchObject({ recognize: 0, understand: 1, apply: 0 })
    expect(byId['bai-5']).toMatchObject({ recognize: 1, understand: 0, apply: 1 })
    expect(byId['bai-6']).toMatchObject({ recognize: 0, understand: 1, apply: 1 })
    for (const lesson of result) {
      expect(matrixLevelTotal(lesson.counts)).toBe(lesson.quota)
      expect(matrixTypeTotal(lesson.counts)).toBe(lesson.quota)
    }
  })

  it('keeps a recognize requirement off an apply slot when both levels exist', () => {
    const spread = spreadLessonCounts(
      ['recognize-node', 'apply-node'],
      { recognize: 1, understand: 0, apply: 1, mcq: 2, trueFalse: 0, essay: 0 },
      ['Recognize', 'Apply'],
    )
    const recognize = spread.find((node) => node.knowledgeNodeId === 'recognize-node')
    const apply = spread.find((node) => node.knowledgeNodeId === 'apply-node')
    expect(recognize?.counts.recognize).toBe(1)
    expect(recognize?.counts.apply).toBe(0)
    expect(apply?.counts.apply).toBe(1)
    expect(apply?.counts.recognize).toBe(0)
  })
})

describe('Vận dụng cao in the matrix', () => {
  const withHigh = { recognize: 30, understand: 30, apply: 20, applyHigh: 20, mcq: 100, trueFalse: 0, essay: 0 }

  it('keeps the Vận dụng cao share of the paper and balances every row', () => {
    const result = allocateLessons(
      [
        { lessonId: 'bai-1', knowledgeNodeIds: ['k1', 'k2'] },
        { lessonId: 'bai-2', knowledgeNodeIds: ['k3'] },
      ],
      10,
      withHigh,
    )
    expect(result.reduce((sum, lesson) => sum + lesson.counts.applyHigh, 0)).toBe(2)
    for (const lesson of result) {
      expect(matrixLevelTotal(lesson.counts)).toBe(matrixTypeTotal(lesson.counts))
      for (const node of lesson.nodes) expect(matrixLevelTotal(node.counts)).toBe(matrixTypeTotal(node.counts))
    }
  })

  it('puts Vận dụng cao on Vận dụng cao requirements first, else on a Vận dụng requirement, never on Nhận biết', () => {
    const counts = { recognize: 1, understand: 0, apply: 0, applyHigh: 2, mcq: 3, trueFalse: 0, essay: 0 }
    const preferred = spreadLessonCounts(['nb', 'vd', 'vdc'], counts, ['Recognize', 'Apply', 'ApplyHigh'])
    expect(preferred.find((n) => n.knowledgeNodeId === 'vdc')?.counts.applyHigh).toBe(2)
    expect(preferred.find((n) => n.knowledgeNodeId === 'nb')?.counts.applyHigh).toBe(0)

    const fallback = spreadLessonCounts(['nb', 'vd'], counts, ['Recognize', 'Apply'])
    expect(fallback.find((n) => n.knowledgeNodeId === 'vd')?.counts.applyHigh).toBe(2)
    expect(fallback.find((n) => n.knowledgeNodeId === 'nb')?.counts.recognize).toBe(1)
  })
})

describe('several chapters', () => {
  const lesson = (chapterId: string, id: string) => ({ lessonId: id, chapterId, knowledgeNodeIds: [`${id}-k`] })

  it('gives a longer chapter more questions, then splits evenly over its lessons', () => {
    const quotas = splitQuotas(20, [
      { chapterId: 'c1', weight: 4 },
      { chapterId: 'c2', weight: 8 }, { chapterId: 'c2', weight: 8 },
    ])
    expect(quotas[0]).toBe(5)
    expect(quotas[1] + quotas[2]).toBe(15)
    expect(quotas[1]).toBe(8)
  })

  it('caps a chapter at one and a half times an equal share, keeping one question per chapter', () => {
    expect(splitAcrossChapters(20, [1, 19])).toEqual([5, 15])
    const quotas = splitAcrossChapters(10, [1, 1, 30])
    expect(quotas.reduce((sum, quota) => sum + quota, 0)).toBe(10)
    expect(Math.min(...quotas)).toBeGreaterThanOrEqual(1)
    expect(Math.max(...quotas)).toBeLessThanOrEqual(5)
  })

  it('gives the heaviest chapters a question first when the paper is small', () => {
    expect(splitAcrossChapters(2, [1, 5, 3])).toEqual([0, 1, 1])
  })

  it('keeps the even split over lessons when only one chapter is chosen', () => {
    expect(splitQuotas(10, [{ chapterId: 'c1' }, { chapterId: 'c1' }, { chapterId: 'c1' }])).toEqual([4, 3, 3])
    expect(splitQuotas(10, [{}, {}, {}])).toEqual([4, 3, 3])
  })

  it('does not drop the last chapter when the paper is smaller than the lesson count', () => {
    const result = allocateLessons(
      [lesson('c1', 'a1'), lesson('c1', 'a2'), lesson('c1', 'a3'), lesson('c2', 'b1'), lesson('c2', 'b2'), lesson('c2', 'b3')],
      2,
      ratios,
    )
    expect(result.map((item) => item.quota)).toEqual([1, 0, 0, 1, 0, 0])
  })

  it('keeps the paper ratio of levels across chapters', () => {
    const levelled = (chapterId: string, id: string, requirementLevels: string[]) => ({
      lessonId: id,
      chapterId,
      knowledgeNodeIds: requirementLevels.map((_, index) => `${id}-k${index}`),
      requirementLevels,
    })
    const result = allocateLessons(
      [
        levelled('c1', 'a1', ['Recognize', 'Understand']),
        levelled('c1', 'a2', ['Recognize', 'Apply']),
        levelled('c1', 'a3', ['Understand', 'Apply']),
      ],
      10,
      { recognize: 40, understand: 30, apply: 20, applyHigh: 10, mcq: 50, trueFalse: 30, essay: 20 },
    )
    const sum = (key: 'recognize' | 'understand' | 'apply' | 'applyHigh') =>
      result.reduce((total, item) => total + item.counts[key], 0)
    expect([sum('recognize'), sum('understand'), sum('apply'), sum('applyHigh')]).toEqual([4, 3, 2, 1])
  })
})
