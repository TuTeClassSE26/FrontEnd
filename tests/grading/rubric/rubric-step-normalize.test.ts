import { describe, expect, it } from 'vitest'
import { normalizeRubricPayload } from '@/features/grading/utils/normalizeRubricPayload'

describe('Rubric step normalization', () => {
  it('reads camelCase checkpoints of AI-generated assignments (expectedOutcome, stepOrder)', () => {
    const rubric=normalizeRubricPayload({
      methods: [{
        methodId: 'M01',
        isPrimary: true,
        checkpoints: [
          { stepOrder: 1, name: 'Đặt phương trình', expectedOutcome: 'Đưa về $(x-1)(x-2)=0$', criteria: '', maxScore: 1, isMandatory: true },
          { stepOrder: 2, name: 'Kết luận', expectedOutcome: '$x=1$ hoặc $x=2$', criteria: '', maxScore: 1, isMandatory: false },
        ],
      }],
    })

    expect(rubric.steps.map(s => s.solutionKey)).toEqual(['Đưa về $(x-1)(x-2)=0$', '$x=1$ hoặc $x=2$'])
    expect(rubric.steps.map(s => s.stepNumber)).toEqual([1, 2])
  })

  it('keeps an optional step flag and treats a missing flag as mandatory', () => {
    const rubric=normalizeRubricPayload({
      steps: [
        { stepNumber: 1, description: 'Điều kiện', maxScore: 1, isMandatory: false },
        { stepNumber: 2, description: 'Giải', maxScore: 1, is_mandatory: true },
        { stepNumber: 3, description: 'Kết luận', maxScore: 1 },
        { stepNumber: 4, description: 'Phụ', maxScore: 1, is_mandatory: false },
      ],
    })

    expect(rubric.steps.map(s => s.isMandatory)).toEqual([false, undefined, undefined, false])
  })
})
