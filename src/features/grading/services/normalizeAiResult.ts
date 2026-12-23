import type { SingleQuestionEvaluationResult, StepErrorResult, StepEvaluationResult } from '../types/essayGrading.types'

type FeedbackObject=Record<string, unknown>
function object(value: unknown): FeedbackObject {
  return value!==null&&typeof value==='object'&&!Array.isArray(value)? value as FeedbackObject:{}
}
function decode(value: unknown): unknown {
  for(let depth=0;depth<5&&typeof value==='string';depth++) {
    try { value=JSON.parse(value) as unknown } catch { break }
  }
  return value
}
function read(source: FeedbackObject, ...keys: string[]): unknown {
  return keys.map(key => source[key]).find(value => value!==undefined&&value!==null)
}
function text(value: unknown): string { return typeof value==='string'? value:'' }
function optionalText(value: unknown): string|null { return typeof value==='string'? value:null }
function number(value: unknown): number|null { return typeof value==='number'&&Number.isFinite(value)? value:null }
const stepKeys=['stepResults', 'StepResults', 'step_results', 'stepEvaluations', 'StepEvaluations', 'step_evaluations']
function steps(source: FeedbackObject): unknown[]|undefined {
  return stepKeys.map(key => source[key]).find(Array.isArray)
}

export function extractOverallSummary(feedback: string): string {
  if(!feedback) return ''
  const trimmed=feedback.trim()
  const parts=trimmed.split(/(?:\r?\n|\s+)(?:[•\-*]\s*)?(?:Bước|Step)\s*\d+[:.]/i)
  if(parts.length>1&&parts[0].trim()) return parts[0].trim()
  const lines=trimmed.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
    .filter(line => !/^(?:[•\-*]\s*)?(?:bước|step)\s*\d+[:.]/i.test(line))
  return lines.length? lines.join(' '):trimmed
}
export function formatAiPoint(value: number): string {
  return Number.isFinite(value)? Number(value.toFixed(2)).toString():'0'
}

function normalizeError(value: unknown, index: number): StepErrorResult|null {
  const row=object(value)
  const errorCode=text(read(row, 'errorCode', 'ErrorCode', 'error_code')).trim()
  const category=text(read(row, 'category', 'Category')).trim()
  const evidence=text(read(row, 'evidence', 'Evidence')).trim()
  if(!errorCode||!category||!evidence) return null
  return {
    errorId: text(read(row, 'errorId', 'ErrorId', 'error_id')).trim()||`err-${index+1}`,
    errorCode,
    category,
    evidence,
    expectedCorrection: optionalText(read(row, 'expectedCorrection', 'ExpectedCorrection', 'expected_correction')),
    rootErrorId: optionalText(read(row, 'rootErrorId', 'RootErrorId', 'root_error_id')),
    confidence: number(read(row, 'confidence', 'Confidence')),
    verificationStatus: text(read(row, 'verificationStatus', 'VerificationStatus', 'verification_status')).trim()||'AI_DETECTED',
    teacherNote: optionalText(read(row, 'teacherNote', 'TeacherNote', 'teacher_note')),
  }
}

function normalizeStep(value: unknown, index: number): StepEvaluationResult {
  const row=object(value)
  const cap=number(read(row, 'maxScore', 'MaxScore', 'max_score'))
  const award=number(read(row, 'awardedScore', 'AwardedScore', 'awarded_score'))
  const allocated=cap!==null&&award!==null&&cap>=0&&award>=0&&award<=cap
  const deduction=number(read(row, 'deduction', 'Deduction'))
  const rawStatus=text(read(row, 'status', 'Status', 'gradingStatus', 'GradingStatus', 'state', 'State')).toUpperCase()
  const correct=read(row, 'isCorrect', 'IsCorrect')
  let status: StepEvaluationResult['status']='failed'
  if(allocated&&cap>0) {
    if(award>=cap) status='passed'
    else if(award>0) status='partial'
    else status='failed'
  } else if(['SKIPPED', 'FAILED', 'INCORRECT', 'WRONG', 'FALSE'].includes(rawStatus)||correct===false) status='failed'
  else if(['PASSED', 'CORRECT', 'CONSEQUENTIAL_ERROR', 'SUCCESS', 'TRUE'].includes(rawStatus)||correct===true) status='passed'
  else if(['PARTIAL', 'CALCULATION_ERROR', 'PARTIAL_CORRECT'].includes(rawStatus)) status='partial'
  const stepName=text(read(row, 'stepName', 'StepName', 'step_name')).trim()||null
  const feedback=text(read(row, 'feedback', 'Feedback', 'comment', 'Comment', 'explanation', 'Explanation')).trim()
  const reasoning=text(read(row, 'reasoning', 'Reasoning', 'reason', 'Reason', 'note', 'Note')).trim()
  const rawErrors=read(row, 'errors', 'Errors')
  const errors=Array.isArray(rawErrors)
    ? rawErrors.map(normalizeError).filter((error): error is StepErrorResult => error!==null)
    : []
  return {
    stepNumber: number(read(row, 'stepNumber', 'StepNumber', 'step_number', 'stepIndex', 'StepIndex', 'step_index'))??index+1,
    stepName,
    description: typeof value==='string'? value:stepName??text(read(row, 'description', 'Description', 'stepDescription', 'StepDescription', 'step_description', 'content', 'Content', 'text', 'Text', 'criteria', 'Criteria', 'name', 'Name')),
    maxScore: allocated? cap:null, awardedScore: allocated? award:null,
    deduction: deduction!==null&&deduction>=0? deduction:null,
    status,
    matchedKeyStepId: optionalText(read(row, 'matchedKeyStepId', 'MatchedKeyStepId', 'matched_key_step_id')),
    matchedMethodId: optionalText(read(row, 'matchedMethodId', 'MatchedMethodId', 'matched_method_id')),
    consequentialError: Boolean(read(row, 'consequentialError', 'ConsequentialError', 'consequential_error', 'isConsequentialError', 'IsConsequentialError')),
    isFirstMeaningfulError: Boolean(read(row, 'isFirstMeaningfulError', 'IsFirstMeaningfulError', 'is_first_meaningful_error')),
    feedback: reasoning&&feedback&&reasoning!==feedback? `${feedback}\n\n*Chi tiết:* ${reasoning}`:reasoning||feedback,
    evidence: optionalText(read(row, 'evidence', 'Evidence')),
    confidence: number(read(row, 'confidence', 'Confidence')),
    verifierType: optionalText(read(row, 'verifierType', 'VerifierType', 'verifier_type')),
    errors,
    teacherVerified: Boolean(read(row, 'teacherVerified', 'TeacherVerified', 'teacher_verified')),
  }
}

export function normalizeAiResult(source: unknown, defaultMaxScore: number): SingleQuestionEvaluationResult|null {
  const parsed=decode(source)
  if(parsed===null||typeof parsed!=='object') return null
  const outer=object(parsed)
  let target=outer
  if(!steps(outer)) {
    const nested=read(outer, 'data', 'result', 'aiResult')
    if(nested&&typeof nested==='object') target=object(nested)
  }
  const alignment=object(decode(read(target, 'step_alignment_details', 'stepAlignmentDetails')))
  const metadata=object(decode(target.ai_result??alignment))
  const directSteps=steps(target)
  const aliases: Record<string, string>={
    detected_alternative_method: 'detectedAlternativeMethod', is_auto_generated_rubric: 'isAutoGeneratedRubric',
    warning_message: 'warningMessage', overall_feedback: 'overallFeedback', reference_id: 'referenceId',
    reference_version: 'referenceVersion', detected_method_id: 'detectedMethodId',
    detected_method_name: 'detectedMethodName', method_match_confidence: 'methodMatchConfidence',
  }
  const canonical={ ...target }
  for(const [snake, camel] of Object.entries(aliases)) if(canonical[snake]!==undefined&&canonical[snake]!==null) canonical[camel]=canonical[snake]
  target={ ...metadata, ...canonical }
  const breakdown=decode(read(target, 'rubric_breakdown', 'rubricBreakdown'))
  const rows=Array.isArray(parsed)? parsed:directSteps??steps(target)??steps(alignment)
    ??(Array.isArray(breakdown)? breakdown:steps(object(breakdown)))??[]
  const feedback=read(target, 'overallFeedback', 'overall_feedback', 'generalFeedback', 'GeneralFeedback', 'general_feedback', 'feedback', 'Feedback', 'comment', 'Comment', 'summary', 'Summary')
    ??read(outer, 'generalFeedback', 'GeneralFeedback', 'general_feedback', 'feedback', 'Feedback')
  if(!rows.length&&!feedback&&!['review_status', 'reviewStatus', 'suggested_score', 'suggestedScore', 'score', 'Score'].some(key => target[key]!==undefined&&target[key]!==null)) return null
  const score=number(read(target, 'suggested_score', 'suggestedScore', 'SuggestedScore', 'score', 'Score', 'totalAwardedScore', 'TotalAwardedScore', 'total_score', 'totalScore', 'TotalScore'))
    ??number(read(outer, 'score', 'Score'))??0
  const reasons=read(target, 'teacher_review_reasons', 'teacherReviewReasons', 'TeacherReviewReasons')??outer.teacherReviewReasons
  return {
    score,
    maxScore: number(read(target, 'maxPossibleScore', 'MaxPossibleScore', 'maxScore', 'MaxScore', 'max_score'))??number(outer.maxScore)??defaultMaxScore,
    hasOfficialRubric: Boolean(read(target, 'hasOfficialRubric', 'HasOfficialRubric')??outer.hasOfficialRubric??!read(target, 'isAutoGeneratedRubric', 'is_auto_generated_rubric')),
    warning: optionalText(read(target, 'warning', 'warningMessage', 'warning_message')),
    referenceId: optionalText(read(target, 'referenceId', 'reference_id')),
    referenceVersion: number(read(target, 'referenceVersion', 'reference_version')),
    detectedMethodId: optionalText(read(target, 'detectedMethodId', 'detected_method_id')),
    methodMatchConfidence: number(read(target, 'methodMatchConfidence', 'method_match_confidence')),
    reviewStatus: text(read(target, 'review_status', 'reviewStatus', 'ReviewStatus')??outer.reviewStatus),
    teacherReviewReasons: Array.isArray(reasons)? reasons.filter((reason): reason is string => typeof reason==='string'):[],
    detectedAlternativeMethod: Boolean(read(target, 'detectedAlternativeMethod', 'DetectedAlternativeMethod', 'detected_alternative_method')??outer.detectedAlternativeMethod),
    detectedMethodName: optionalText(read(target, 'detectedMethodName', 'DetectedMethodName', 'detected_method_name', 'methodName', 'method_name')),
    generalFeedback: extractOverallSummary(text(feedback)),
    stepResults: rows.map(normalizeStep),
  }
}
