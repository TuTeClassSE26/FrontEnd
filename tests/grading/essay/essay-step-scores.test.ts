import { describe, expect, it } from 'vitest'
import { normalizeAiResult } from '@/features/grading/components/ai-grading/EssayQuestionAiGradingCard'

describe('explicit essay step allocations', () => {
  it('keeps names across HTTP, batch, alignment and breakdown payloads', () => {
    const step = { stepIndex: 7, stepName: 'Apply formula', description: 'Old description', deduction: 0 }
    for (const payload of [
      { stepEvaluations: [step] },
      { step_evaluations: [step] },
      { stepAlignmentDetails: JSON.stringify({ stepEvaluations: [step] }) },
      { rubric_breakdown: JSON.stringify([{ step_index: 7, step_name: 'Apply formula', deduction: 0 }]) },
    ]) {
      const result = normalizeAiResult(payload, 5)
      expect(result?.stepResults[0]).toMatchObject({ stepName: 'Apply formula', description: 'Apply formula' })
      expect(normalizeAiResult(result, 5)?.stepResults[0].stepName).toBe('Apply formula')
    }
  })

  it('keeps absent or blank names null rather than deriving them from feedback or checkpoint IDs', () => {
    for (const name of [undefined, null, '  ']) {
      expect(normalizeAiResult({ stepEvaluations: [{ stepIndex: 9, stepName: name, feedback: 'Good work', matchedKeyStepId: 'checkpoint_3' }] }, 5)?.stepResults[0])
        .toMatchObject({ stepName: null, description: '' })
    }
  })
  it('preserves alternative-method point allocations without rubric matches', () => {
    const result = normalizeAiResult({ suggestedScore: 5, stepEvaluations: [
      { stepIndex: 3, maxScore: 2.5, awardedScore: 2.5, deduction: 0, matchedMethodId: null, matchedKeyStepId: null },
    ] }, 5)
    expect(result?.stepResults[0]).toMatchObject({ stepNumber: 3, maxScore: 2.5, awardedScore: 2.5, matchedMethodId: null, matchedKeyStepId: null })
  })

  it('keeps legacy missing allocations null even with a checkpoint and zero deduction', () => {
    expect(normalizeAiResult({ stepEvaluations: [
      { stepIndex: 1, matchedKeyStepId: 'checkpoint_1', matchedMethodId: 'method-2', deduction: 0, status: 'failed', consequentialError: true },
    ] }, 5)?.stepResults[0]).toMatchObject({ maxScore: null, awardedScore: null, deduction: 0, status: 'failed', matchedMethodId: 'method-2' })
  })

  it('preserves zero allocations and does not recalculate from deduction', () => {
    expect(normalizeAiResult({ stepResults: [
      { stepNumber: 1, maxScore: 0, awardedScore: 0, deduction: 0 },
      { stepNumber: 2, maxScore: 4, awardedScore: 2, deduction: 0 },
    ] }, 5)?.stepResults.map(s => [s.awardedScore, s.maxScore])).toEqual([[0, 0], [2, 4]])
  })

  it('reads legacy breakdown allocations and retains identity through repeated normalization', () => {
    const result = normalizeAiResult({ suggested_score: 3, rubric_breakdown: JSON.stringify([
      { step_index: 2, max_score: 4, awarded_score: 3, matched_key_step_id: 'checkpoint_2', matched_method_id: 'method-1', deduction: 1 },
    ]) }, 5)
    expect(normalizeAiResult(result, 5)?.stepResults[0]).toMatchObject({ maxScore: 4, awardedScore: 3, matchedKeyStepId: 'checkpoint_2', matchedMethodId: 'method-1' })
  })

  it('treats empty evaluations as authoritative over stale breakdown and keeps the total', () => {
    for (const key of ['stepResults', 'stepEvaluations', 'step_evaluations']) {
      expect(normalizeAiResult({ result: { suggestedScore: 4, [key]: [], rubric_breakdown: '[{"step_index":1,"deduction":2}]' } }, 5)).toMatchObject({ score: 4, stepResults: [] })
    }
  })

  it('does not display incomplete or invalid allocation pairs as valid points', () => {
    for (const step of [{ maxScore: 4 }, { awardedScore: 2 }, { maxScore: 1, awardedScore: 2 }, { maxScore: -1, awardedScore: 0 }]) {
      expect(normalizeAiResult({ stepEvaluations: [step] }, 5)?.stepResults[0]).toMatchObject({ maxScore: null, awardedScore: null })
    }
  })

  it('does not label a method alternative merely because it has a detected name', () => {
    expect(normalizeAiResult({ suggestedScore: 5, detectedMethodName: 'C?ch gi?i ch?nh', stepEvaluations: [] }, 5)?.detectedAlternativeMethod).toBe(false)
  })

  it('keeps taxonomy errors[] through normalize for HTTP and batch shapes', () => {
    const error = {
      errorId: 'err-s2-01',
      errorCode: 'FACTORISATION_ERROR',
      category: 'ALGEBRAIC_ERROR',
      evidence: '(x-2)(x-2)',
      verificationStatus: 'AI_DETECTED',
      confidence: 0.91,
    }
    for (const payload of [
      { stepEvaluations: [{ stepIndex: 2, status: 'LOGIC_ERROR', errors: [error] }] },
      { step_evaluations: [{ step_index: 2, status: 'LOGIC_ERROR', errors: [error] }] },
    ]) {
      const step = normalizeAiResult(payload, 5)?.stepResults[0]
      expect(step?.errors).toHaveLength(1)
      expect(step?.errors?.[0]).toMatchObject({
        errorId: 'err-s2-01',
        errorCode: 'FACTORISATION_ERROR',
        category: 'ALGEBRAIC_ERROR',
        evidence: '(x-2)(x-2)',
        verificationStatus: 'AI_DETECTED',
        confidence: 0.91,
      })
    }
  })
})


describe('backend receiver feedback compatibility', () => {
  it('reads the complete new HTTP object and retains review and provenance', () => {
    const result = normalizeAiResult(JSON.stringify({ suggestedScore: 6.68, overallFeedback: 'Overall review',
      reviewStatus: 'HIGH_RISK_MANDATORY_REVIEW', teacherReviewReasons: ['Check method'],
      isAutoGeneratedRubric: true, warningMessage: 'Generated rubric', referenceId: 'M01',
      detectedMethodId: null, detectedAlternativeMethod: false, detectedMethodName: 'Other name',
      stepEvaluations: [{ stepIndex: 1, deduction: 3.32, evidence: 'x = 2', confidence: 0.95, verifierType: 'LLM_ADJUDICATOR' }],
    }), 10)
    expect(result).toMatchObject({ score: 6.68, generalFeedback: 'Overall review', hasOfficialRubric: false,
      warning: 'Generated rubric', referenceId: 'M01', detectedAlternativeMethod: false,
      teacherReviewReasons: ['Check method'] })
    expect(normalizeAiResult(result, 10)?.stepResults[0]).toMatchObject({ evidence: 'x = 2', confidence: 0.95, verifierType: 'LLM_ADJUDICATOR' })
  })

  it('keeps persisted RabbitMQ score and empty rows over producer alignment metadata', () => {
    expect(normalizeAiResult({ suggested_score: 6.68, step_evaluations: [], ai_result: {
      suggestedScore: 9, stepEvaluations: [{ deduction: 1 }], overallFeedback: 'Review',
      detectedAlternativeMethod: true, reviewStatus: 'MEDIUM_RISK_REVIEW_RECOMMENDED',
    } }, 10)).toMatchObject({ score: 6.68, stepResults: [], generalFeedback: 'Review', detectedAlternativeMethod: true })
  })

  it('continues reading bare legacy step arrays', () => {
    expect(normalizeAiResult(JSON.stringify([{ stepIndex: 2, deduction: 0, feedback: 'Legacy' }]), 10)?.stepResults[0])
      .toMatchObject({ stepNumber: 2, deduction: 0, awardedScore: null, maxScore: null })
  })

  it('distinguishes passed, partial, and zero-award failed steps by allocated points', () => {
    const result = normalizeAiResult({
      suggestedScore: 0.75,
      stepEvaluations: [
        { stepIndex: 1, status: 'CORRECT', maxScore: 0.25, awardedScore: 0.25, deduction: 0 },
        { stepIndex: 2, status: 'CALCULATION_ERROR', maxScore: 0.5, awardedScore: 0.25, deduction: 0.25 },
        { stepIndex: 3, status: 'PARTIAL_CORRECT', maxScore: 0.5, awardedScore: 0.25, deduction: 0.25 },
        { stepIndex: 4, status: 'CALCULATION_ERROR', maxScore: 0.25, awardedScore: 0, deduction: 0.25 },
      ],
    }, 1.5)
    expect(result?.stepResults.map(s => s.status)).toEqual(['passed', 'partial', 'partial', 'failed'])
  })
})
