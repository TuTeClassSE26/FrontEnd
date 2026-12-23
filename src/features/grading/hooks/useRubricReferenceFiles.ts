import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { message } from 'antd'
import { useEffect, useRef } from 'react'
import { hasLocalRubricReference,persistRubricTeacherReference } from '../services/rubricTeacherReference'
import type { RubricMethod } from '../types/essayGrading.types'
import type { TeacherReferenceContext } from '../types/teacherReference.types'
import { answerText,isValidPersistedUuid } from '../utils/rubricEditor'

interface Options {
  referenceContent: string|null
  methods: RubricMethod[]
  finalAnswer: string
  isReadOnly: boolean
  assignmentId: string
  questionId: string
  teacherReferenceContext?: TeacherReferenceContext
  prepareTeacherReferenceContext?: () => Promise<TeacherReferenceContext>
  /** Epoch of the current question scope; results of an older scope are ignored. */
  getEpoch: () => number
  isCurrent: (epoch: number) => boolean
  setReferenceContent: (content: string) => void
}

const MANAGED_FILE = /teacher-reference-[0-9a-f]{8}-[0-9a-f-]{27}/gi

// Every text field of the barem that can carry an attached file (method description, step, "cách làm", criteria).
const methodTexts = (list: RubricMethod[]) => list
  .flatMap(method => [method.methodName, ...method.steps.flatMap(step => [step.description, step.solutionKey ?? '', step.criteria ?? ''])])
  .filter(Boolean)

const hasLocalFiles = (reference: string|null|undefined, list: RubricMethod[]) =>
  hasLocalRubricReference(reference) || methodTexts(list).some(text => hasLocalRubricReference(text))

const managedIdsOf = (reference: string|null|undefined, list: RubricMethod[]) =>
  new Set([reference ?? '', ...methodTexts(list)].flatMap(text => text.match(MANAGED_FILE) ?? []).map(marker => marker.toLowerCase()))

const replaceMarkers = (list: RubricMethod[], replacements: Map<string, string>) => {
  const swap = (text?: string) => {
    let next = text
    if (next) for (const [from, to] of replacements) next = next.replaceAll(from, to)
    return next
  }
  return list.map(method => ({
    ...method,
    methodName: swap(method.methodName) ?? '',
    steps: method.steps.map(step => ({
      ...step,
      description: swap(step.description) ?? '',
      solutionKey: step.solutionKey === undefined ? undefined : swap(step.solutionKey),
      criteria: step.criteria === undefined ? undefined : swap(step.criteria),
    })),
  }))
}

/**
 * Keeps files attached anywhere in the barem in sync with the server reference, without OCR or AI:
 * - new local files are uploaded shortly after they are attached (and again on save);
 * - files removed from the editor are removed from the server reference too;
 * - a failed upload is retried by itself (3s, 6s, 9s) and when the browser comes back online.
 * One run at a time, so concurrent uploads never collide on the reference version.
 */
export function useRubricReferenceFiles({
  referenceContent, methods, finalAnswer, isReadOnly, assignmentId, questionId,
  teacherReferenceContext, prepareTeacherReferenceContext, getEpoch, isCurrent, setReferenceContent,
}: Options) {
  const runRef = useRef<Promise<boolean>|null>(null)
  const failuresRef = useRef(0)
  const latestReferenceRef = useRef(referenceContent)
  latestReferenceRef.current = referenceContent
  const latestMethodsRef = useRef(methods)
  latestMethodsRef.current = methods
  /** The editor assigns its "apply methods" callback here (it is declared after this hook runs). */
  const applyMethodsRef = useRef<(next: RubricMethod[]) => void>(() => undefined)
  // Server files seen in the editor so far; one that disappears from the content was removed by the teacher.
  const knownManagedRef = useRef<Set<string>|null>(null)

  const hasRemovedFiles = (reference: string|null|undefined, list: RubricMethod[]) => {
    const known = knownManagedRef.current
    if (!known) return false
    const current = managedIdsOf(reference, list)
    return [...known].some(marker => !current.has(marker))
  }
  const needsFileSync = (reference: string|null|undefined, list: RubricMethod[]) =>
    hasLocalFiles(reference, list) || hasRemovedFiles(reference, list)

  const persistReferenceFiles = (epoch: number): Promise<boolean> => {
    if (runRef.current) return runRef.current
    if (!needsFileSync(referenceContent, methods)) return Promise.resolve(true)
    const startedReference = referenceContent
    const startedMethods = methods
    const run = (async () => {
      try {
        const context = prepareTeacherReferenceContext ? await prepareTeacherReferenceContext() : teacherReferenceContext ??
          (isValidPersistedUuid(assignmentId) && isValidPersistedUuid(questionId) ? { assignmentId, questionId } : undefined)
        const persisted = await persistRubricTeacherReference({
          context,
          answer: [answerText(finalAnswer), startedReference].filter(Boolean).join('\n\n'),
          extraContent: methodTexts(startedMethods),
          isActive: () => isCurrent(epoch),
        })
        if (!isCurrent(epoch)) return false
        // Only rewrite what the teacher has not touched meanwhile; the follow-up run below covers the rest
        // (already uploaded files are reused, never uploaded twice).
        if (persisted.replacements?.size) lastReplacementsRef.current = new Map([...(lastReplacementsRef.current ?? []), ...persisted.replacements])
        if (persisted.replacements?.size && latestMethodsRef.current === startedMethods)
          applyMethodsRef.current(replaceMarkers(startedMethods, persisted.replacements))
        failuresRef.current = 0
        knownManagedRef.current = managedIdsOf(startedReference, startedMethods)
        if (persisted.attachmentContent !== undefined && latestReferenceRef.current === startedReference)
          setReferenceContent([answerText(startedReference ?? ''), persisted.attachmentContent].filter(Boolean).join('\n\n'))
        return true
      } catch (error: unknown) {
        if (isCurrent(epoch)) {
          failuresRef.current += 1
          const attempt = failuresRef.current
          if (attempt <= 3) window.setTimeout(() => { void persistRef.current?.(epoch) }, 3000 * attempt)
          message.warning(getApiErrorMessage(error, attempt <= 3
            ? 'Chưa lưu được tệp đính kèm. Hệ thống sẽ tự thử lại.'
            : 'Chưa lưu được tệp đính kèm. Tệp vẫn được giữ trên trang, hãy kiểm tra kết nối.'))
        }
        return false
      } finally {
        runRef.current = null
        const changed = latestReferenceRef.current !== startedReference || latestMethodsRef.current !== startedMethods
        if (isCurrent(epoch) && changed && needsFileSync(latestReferenceRef.current, latestMethodsRef.current))
          window.setTimeout(() => { void persistRef.current?.(epoch) }, 0)
      }
    })()
    runRef.current = run
    return run
  }
  const lastReplacementsRef = useRef<Map<string, string>|null>(null)
  const persistRef = useRef<typeof persistReferenceFiles|null>(null)
  persistRef.current = persistReferenceFiles

  useEffect(() => {
    if (isReadOnly) return
    const retryOnline = () => { failuresRef.current = 0; void persistRef.current?.(getEpoch()) }
    window.addEventListener('online', retryOnline)
    return () => window.removeEventListener('online', retryOnline)
  }, [isReadOnly, getEpoch])

  useEffect(() => {
    const removed = hasRemovedFiles(referenceContent, methods)
    knownManagedRef.current = new Set([...(knownManagedRef.current ?? []), ...managedIdsOf(referenceContent, methods)])
    if (isReadOnly || !(hasLocalFiles(referenceContent, methods) || removed)) return
    const epoch = getEpoch()
    const timer = window.setTimeout(() => { void persistReferenceFiles(epoch) }, 800)
    return () => window.clearTimeout(timer)
    // The sync decision depends on the content only; the closure is refreshed through persistRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [referenceContent, methods, isReadOnly])

  return {
    persistReferenceFiles,
    applyMethodsRef,
    /** Swaps browser-only file markers in a payload built before the upload finished for their server links. */
    withUploadedLinks: (list: RubricMethod[]) => lastReplacementsRef.current?.size ? replaceMarkers(list, lastReplacementsRef.current) : list,
    /** Forget which server files were seen (a different question is now being edited). */
    resetKnownFiles: () => { knownManagedRef.current = null; lastReplacementsRef.current = null },
    /** True while some text still points at a browser-only file that was not uploaded. */
    hasLocalLinks: (list: RubricMethod[]) => hasLocalFiles(null, list),
  }
}
