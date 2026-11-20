import { describe, expect, it } from 'vitest'
import { buildConfirmAiFeedbackJson } from '@/features/grading/utils/essayErrorFeedbackJson'

describe('buildConfirmAiFeedbackJson', () => {
  const source = JSON.stringify({
    suggestedScore: 7,
    overallFeedback: 'keep-me',
    stepEvaluations: [{
      stepIndex: 1,
      status: 'LOGIC_ERROR',
      errors: [{
        errorId: 'err-a',
        errorCode: 'FACTORISATION_ERROR',
        category: 'ALGEBRAIC_ERROR',
        evidence: '(x-2)(x-2)',
        verificationStatus: 'AI_DETECTED',
      }],
    }],
  })

  it('attaches teacherAction intents and strips forged verificationStatus', () => {
    const json = buildConfirmAiFeedbackJson(source, 10, {
      'err-a': {
        teacherAction: 'correct',
        errorCode: 'LIKE_TERMS_ERROR',
        category: 'ALGEBRAIC_ERROR',
        teacherNote: 'Sửa mã',
      },
    })
    expect(json).toBeTruthy()
    const parsed = JSON.parse(json!) as {
      overallFeedback: string
      stepEvaluations: Array<{ errors: Array<Record<string, unknown>> }>
    }
    expect(parsed.overallFeedback).toBe('keep-me')
    const error = parsed.stepEvaluations[0].errors[0]
    expect(error.teacherAction).toBe('CORRECT')
    expect(error.errorCode).toBe('LIKE_TERMS_ERROR')
    expect(error.verificationStatus).toBeUndefined()
  })

  it('marks reject intent', () => {
    const json = buildConfirmAiFeedbackJson(source, 10, {
      'err-a': {
        teacherAction: 'reject',
        errorCode: 'FACTORISATION_ERROR',
        category: 'ALGEBRAIC_ERROR',
        teacherNote: 'AI sai',
      },
    })
    const error = JSON.parse(json!).stepEvaluations[0].errors[0]
    expect(error.teacherAction).toBe('REJECT')
  })
})
