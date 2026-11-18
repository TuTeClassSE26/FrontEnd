import type { StepErrorResult, StepEvaluationResult } from '../types/essayGrading.types'
import type { TeacherErrorAction } from '../constants/mathErrorTaxonomy'
import { categoryForCode } from '../constants/mathErrorTaxonomy'
import { normalizeAiResult } from '../services/normalizeAiResult'

export type LocalErrorEdit = {
  teacherAction: TeacherErrorAction
  errorCode: string
  category: string
  teacherNote: string
}

/** Build confirm payload JSON: keep structure, attach teacherAction intents (BE derives status). */
export function buildConfirmAiFeedbackJson(
  sourceJson: string | null | undefined,
  maxScore: number,
  edits: Record<string, LocalErrorEdit>,
): string | null {
  if (!sourceJson?.trim()) return null
  let root: Record<string, unknown>
  try {
    root = JSON.parse(sourceJson) as Record<string, unknown>
  } catch {
    return sourceJson
  }

  const stepKeys = ['step_evaluations', 'stepEvaluations', 'stepResults'] as const
  for (const key of stepKeys) {
    const steps = root[key]
    if (!Array.isArray(steps)) continue
    root[key] = steps.map((step) => patchStepErrors(step, edits))
  }

  if (root.ai_result && typeof root.ai_result === 'object' && !Array.isArray(root.ai_result)) {
    const nested = { ...(root.ai_result as Record<string, unknown>) }
    for (const key of ['step_evaluations', 'stepEvaluations'] as const) {
      if (Array.isArray(nested[key])) {
        nested[key] = (nested[key] as unknown[]).map((step) => patchStepErrors(step, edits))
      }
    }
    root.ai_result = nested
  }

  // Ensure normalize still sees edits even if source used uncommon keys.
  const normalized = normalizeAiResult(root, maxScore)
  if (normalized && !stepKeys.some((k) => Array.isArray(root[k]))) {
    root.stepEvaluations = normalized.stepResults.map((step) => ({
      stepIndex: step.stepNumber,
      stepName: step.stepName,
      status: step.status,
      errors: (step.errors ?? []).map((error) => serializeError(error, edits[error.errorId])),
    }))
  }

  return JSON.stringify(root)
}

function patchStepErrors(step: unknown, edits: Record<string, LocalErrorEdit>): unknown {
  if (!step || typeof step !== 'object' || Array.isArray(step)) return step
  const row = { ...(step as Record<string, unknown>) }
  const errors = row.errors ?? row.Errors
  if (!Array.isArray(errors)) return row
  const next = errors.map((error) => {
    if (!error || typeof error !== 'object' || Array.isArray(error)) return error
    const err = { ...(error as Record<string, unknown>) }
    const id = String(err.errorId ?? err.ErrorId ?? err.error_id ?? '')
    const edit = edits[id]
    if (!edit) return err
    err.errorCode = edit.errorCode
    err.category = edit.category || categoryForCode(edit.errorCode) || err.category
    err.teacherNote = edit.teacherNote || null
    err.teacherAction = edit.teacherAction === 'keep'
      ? 'KEEP'
      : edit.teacherAction === 'reject'
        ? 'REJECT'
        : 'CORRECT'
    // Do not send forged TEACHER_VERIFIED — BE owns status.
    delete err.verificationStatus
    delete err.VerificationStatus
    return err
  })
  row.errors = next
  if ('Errors' in row) row.Errors = next
  return row
}

function serializeError(error: StepErrorResult, edit?: LocalErrorEdit) {
  const errorCode = edit?.errorCode ?? error.errorCode
  return {
    errorId: error.errorId,
    errorCode,
    category: edit?.category ?? categoryForCode(errorCode) ?? error.category,
    evidence: error.evidence,
    expectedCorrection: error.expectedCorrection,
    rootErrorId: error.rootErrorId,
    confidence: error.confidence,
    teacherNote: edit?.teacherNote ?? error.teacherNote,
    teacherAction: edit
      ? edit.teacherAction === 'keep' ? 'KEEP' : edit.teacherAction === 'reject' ? 'REJECT' : 'CORRECT'
      : 'KEEP',
  }
}

export function collectErrorsFromResult(steps: StepEvaluationResult[] | undefined): StepErrorResult[] {
  if (!steps) return []
  return steps.flatMap((step) => step.errors ?? [])
}
