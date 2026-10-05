import { describe, expect, it } from 'vitest'
import { normalizeRubricPayload } from '@/features/grading/utils/normalizeRubricPayload'

describe('Batch Rubric Generation Contract & Payload Normalization', () => {
  it('correctly maps snake_case fields from Python AI Worker payload', () => {
    const pythonAiWorkerPayload = {
      rubric_id: 'rubric-py-101',
      question_id: 'q-essay-01',
      is_official: true,
      core_concept: 'Định luật II Newton và bảo toàn động lượng',
      final_answer: 'v = 5 m/s',
      strategy_steps: ['Phân tích lực tác dụng', 'Áp dụng định luật II Newton', 'Viết phương trình động lượng'],
      common_pitfalls: ['Quên đổi đơn vị km/h sang m/s', 'Viết sai dấu vectơ lực'],
      methods: [
        {
          method_id: 'm-1',
          method_name: 'Phương pháp Động lực học',
          is_primary: true,
          checkpoints: [
            {
              step_order: 1,
              name: 'Vẽ giản đồ lực',
              max_score: 0.5,
              expected_outcome: 'Lực P, N, Fms',
            },
            {
              step_order: 2,
              name: 'Tính gia tốc a',
              max_score: 1.0,
              expected_outcome: 'a = 2 m/s^2',
            },
          ],
        },
      ],
    }

    const normalized = normalizeRubricPayload(pythonAiWorkerPayload)

    expect(normalized.rubricId).toBe('rubric-py-101')
    expect(normalized.questionId).toBe('q-essay-01')
    expect(normalized.isOfficial).toBe(true)
    expect(normalized.coreConcept).toBe('Định luật II Newton và bảo toàn động lượng')
    expect(normalized.finalAnswer).toBe('v = 5 m/s')
    expect(normalized.strategySteps).toEqual([
      'Phân tích lực tác dụng',
      'Áp dụng định luật II Newton',
      'Viết phương trình động lượng',
    ])
    expect(normalized.commonPitfalls).toEqual([
      'Quên đổi đơn vị km/h sang m/s',
      'Viết sai dấu vectơ lực',
    ])
    expect(normalized.methods).toHaveLength(1)
    expect(normalized.methods![0]).toMatchObject({
      methodId: 'm-1',
      methodName: 'Phương pháp Động lực học',
      isPrimary: true,
    })
    expect(normalized.methods![0].steps[0]).toMatchObject({
      stepNumber: 1,
      description: 'Vẽ giản đồ lực',
      maxScore: 0.5,
      solutionKey: 'Lực P, N, Fms',
    })
    expect(normalized.methods![0].steps[1]).toMatchObject({
      stepNumber: 2,
      description: 'Tính gia tốc a',
      maxScore: 1.0,
      solutionKey: 'a = 2 m/s^2',
    })
  })

  it('correctly maps camelCase fields from SignalR Realtime Contract', () => {
    const signalrCompletedPayload = {
      rubricId: 'rubric-sr-202',
      questionId: 'q-essay-02',
      isOfficial: false,
      coreConcept: 'Phương trình bậc hai',
      finalAnswer: 'x = 1 hoặc x = 3',
      strategySteps: ['Tính delta', 'Tìm hai nghiệm x1, x2'],
      commonPitfalls: ['Tính sai delta'],
      methods: [
        {
          methodId: 'm-main',
          methodName: 'Dùng công thức nghiệm Delta',
          isPrimary: true,
          steps: [
            {
              stepNumber: 1,
              description: 'Tính Δ = b^2 - 4ac',
              maxScore: 0.5,
              solutionKey: 'Δ = 4',
              criteria: 'Đúng công thức delta',
            },
          ],
        },
      ],
    }

    const normalized = normalizeRubricPayload(signalrCompletedPayload)

    expect(normalized.rubricId).toBe('rubric-sr-202')
    expect(normalized.questionId).toBe('q-essay-02')
    expect(normalized.isOfficial).toBe(false)
    expect(normalized.coreConcept).toBe('Phương trình bậc hai')
    expect(normalized.finalAnswer).toBe('x = 1 hoặc x = 3')
    expect(normalized.strategySteps).toEqual(['Tính delta', 'Tìm hai nghiệm x1, x2'])
    expect(normalized.commonPitfalls).toEqual(['Tính sai delta'])
    expect(normalized.methods![0].steps[0]).toMatchObject({
      stepNumber: 1,
      description: 'Tính Δ = b^2 - 4ac',
      maxScore: 0.5,
      solutionKey: 'Δ = 4',
      criteria: 'Đúng công thức delta',
    })
  })

  it('accurately maps name vs description vs expected_outcome without swapping fields', () => {
    const rawWithBothNameAndDesc = {
      rubric_id: 'rubric-swap-test',
      methods: [
        {
          method_name: 'Cách 1',
          is_primary: true,
          steps: [
            {
              step_order: 1,
              name: 'Bước 1: Lập phương trình gia tốc',
              description: 'a = (v - v0) / t = (10 - 0) / 2 = 5 m/s^2',
              max_score: 1.0,
            },
          ],
        },
      ],
    }

    const normalized = normalizeRubricPayload(rawWithBothNameAndDesc)

    expect(normalized.methods![0].steps[0].description).toBe('Bước 1: Lập phương trình gia tốc')
    expect(normalized.methods![0].steps[0].solutionKey).toBe('a = (v - v0) / t = (10 - 0) / 2 = 5 m/s^2')
  })

  it('handles null or empty payloads gracefully', () => {
    const normalized = normalizeRubricPayload(null)
    expect(normalized.rubricId).toBe('')
    expect(normalized.steps).toEqual([])
    expect(normalized.strategySteps).toEqual([])
    expect(normalized.commonPitfalls).toEqual([])
  })

  it('calculates totalScore strictly from primary method and NEVER sums across multiple alternative methods', () => {
    const multiMethodPayload = {
      rubric_id: 'rubric-multi-01',
      question_id: 'q-essay-multi',
      total_score: 4.0, // Corrupted / incorrectly summed total score from raw payload
      methods: [
        {
          method_id: 'm-1',
          method_name: 'Cách 1: Sử dụng tích phân',
          is_primary: true,
          checkpoints: [
            { step_order: 1, name: 'Bước 1', max_score: 1.0 },
            { step_order: 2, name: 'Bước 2', max_score: 1.0 },
          ],
        },
        {
          method_id: 'm-2',
          method_name: 'Cách 2: Sử dụng hình học',
          is_primary: false,
          checkpoints: [
            { step_order: 1, name: 'Bước 1', max_score: 0.5 },
            { step_order: 2, name: 'Bước 2', max_score: 1.5 },
          ],
        },
      ],
    }

    const normalized = normalizeRubricPayload(multiMethodPayload)

    // Total score must be 2.0 (sum of primary method), NEVER 4.0 (sum of all methods combined)
    expect(normalized.totalScore).toBe(2.0)
    // Primary steps must contain only Method 1's 2 steps
    expect(normalized.steps).toHaveLength(2)
    expect(normalized.steps[0].maxScore).toBe(1.0)
    expect(normalized.steps[1].maxScore).toBe(1.0)
  })

  it('safely parses string maxScore values so upper steps never become 0', () => {
    const payloadWithStringScores = {
      rubric_id: 'rubric-str-01',
      methods: [
        {
          method_name: 'Cách 1',
          is_primary: true,
          checkpoints: [
            { step_order: 1, name: 'Bước 1', max_score: '1.0' },
            { step_order: 2, name: 'Bước 2', max_score: '1.0' },
            { step_order: 3, name: 'Bước 3', max_score: '1.0' },
          ],
        },
      ],
    }

    const normalized = normalizeRubricPayload(payloadWithStringScores)

    expect(normalized.steps).toHaveLength(3)
    expect(normalized.steps[0].maxScore).toBe(1.0)
    expect(normalized.steps[1].maxScore).toBe(1.0)
    expect(normalized.steps[2].maxScore).toBe(1.0)
    expect(normalized.totalScore).toBe(3.0)
  })
})
