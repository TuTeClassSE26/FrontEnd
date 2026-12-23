import { joinEditorSegments,splitEditorSegments } from '@/shared/utils/mathliveContent'
import type { RubricStep } from '../types/essayGrading.types'
import { normalizeSingleRubricStep } from '../utils/normalizeRubricPayload'
export function isValidPersistedUuid(id?: string): boolean {
  if(!id) return false
  const trimmed=id.trim()
  if(!trimmed||trimmed==='00000000-0000-0000-0000-000000000000') return false
  if(trimmed.startsWith('temp-')||trimmed.startsWith('draft-')) return false
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)
}

export function getRubricCacheKey(assignmentId?: string, questionId?: string, questionContent?: string): string {
  const idPart=questionId||(questionContent? `q_${questionContent.trim().slice(0, 30)}`:'default')
  return `session_rubric_cache_${assignmentId||'draft'}_${idPart}`
}

export function cleanMethodName(rawName?: string): string {
  if(!rawName) return ''
  const trimmed=rawName.trim()
  const cleaned=trimmed.replace(/^(phương pháp|cách)\s*\d+[\s:\-–—]*/i, '').trim()
  return cleaned.length>0? cleaned:trimmed
}

export function normalizeSteps(rawSteps: RubricStep[]|undefined, maxScore: number): RubricStep[] {
  if(!rawSteps||rawSteps.length===0) {
    return []
  }
  return rawSteps.map((step, idx) => {
    const norm=normalizeSingleRubricStep(step, idx)
    return {
      ...norm,
      maxScore: Number.isFinite(norm.maxScore)? norm.maxScore:maxScore/rawSteps.length,
    }
  })
}
/** Text (and tables) of an answer, without attached files. */
export const answerText = (value: string) => joinEditorSegments(splitEditorSegments(value).filter(segment => segment.kind === 'text' || segment.block.kind === 'table'))

/** Attached files of an answer, without its text. */
export const answerFiles = (value: string) => joinEditorSegments(splitEditorSegments(value).filter(segment => segment.kind === 'media' && segment.block.kind !== 'table'))
