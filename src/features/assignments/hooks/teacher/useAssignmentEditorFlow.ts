import { useAssignmentFullscreen } from '@/features/assignments/hooks/teacher/useAssignmentFullscreen'
import { useAssignmentQuestionDrafts } from '@/features/assignments/hooks/teacher/useAssignmentQuestionDrafts'
import { assignmentScoreBounds } from '@/features/assignments/utils/assignmentScoreDistribution'
import {
  clearBatchRubricPending,
  failBatchRubricPending,
  getBatchRubricOperation,
  getBatchRubricProgress,
  isBatchRubricPending,
  markBatchRubricPending,
  matchesBatchRubricJob,
  reconcileBatchRubricSnapshot,
  setBatchRubricJobId,
  subscribeBatchRubricStore,
} from '@/features/assignments/utils/batchRubricStore'
import type { TeacherReferenceContext } from '@/features/grading/rubric.contract'
import {
  getRubricReferenceDraft,
  hasLocalRubricReference,
  normalizeRubricPayload,
  persistRubricTeacherReference,
  prepareRubricTeacherReference,
  setRubricReferenceDraft,
  useGenerateRubricsBatch,
} from '@/features/grading/rubric.contract'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import {
  subscribeAppHubStarted,
  subscribeRubricBatchCompleted,
} from '@/services/realtime/appHubConnection'
import {
  joinEditorSegments,
  splitEditorSegments,
} from '@/shared/utils/mathliveContent'
import { message } from 'antd'
import { useEffect, useMemo, useRef, useState } from 'react'
import type {
  AssignmentEditorScreenProps,
  WorkspaceMode,
} from '../../types/assignmentEditor.types'

export function useAssignmentEditorFlow({
  jobId,
  review,
  onDirtyChange,
  onRefreshReview,
  onSave,
  onSaveScores = async () => undefined,
  onSaveReferenceDraft,
  sourceEditing = false,
}: AssignmentEditorScreenProps) {
  const generateBatch = useGenerateRubricsBatch()
  const fullscreen = useAssignmentFullscreen()
  const firstId = review.questions[0]?.questionId ?? ''
  const [activeId, setActiveId] = useState(firstId)
  const [sourceCollapsed, setSourceCollapsed] = useState(false)
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('preview')

  const effectiveJobId =
    jobId || review.job?.jobId || review.job.assignmentId || 'draft'
  const effectiveAssignmentId = onSaveReferenceDraft
    ? ''
    : review.job.assignmentId || ''

  const [isBatchGenerating, setIsBatchGenerating] = useState(
    () =>
      isBatchRubricPending(effectiveJobId) ||
      isBatchRubricPending(effectiveAssignmentId),
  )
  const [batchProgress, setBatchProgress] = useState(0)
  const [batchModalOpen, setBatchModalOpen] = useState(false)
  const [batchMode, setBatchMode] = useState<'missing' | 'all'>('missing')
  const [batchSubmitting, setBatchSubmitting] = useState(false)
  const [batchTargetCount, setBatchTargetCount] = useState(0)
  const batchRequestRef = useRef(false)
  const [isBatchSynchronizing, setIsBatchSynchronizing] = useState(false)
  const [batchSyncError, setBatchSyncError] = useState(false)
  const retryBatchRefreshRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const checkState = () => {
      const pending =
        isBatchRubricPending(effectiveJobId) ||
        isBatchRubricPending(effectiveAssignmentId)
      batchRequestRef.current = pending
      setIsBatchGenerating(pending)
    }
    checkState()
    return subscribeBatchRubricStore(checkState)
  }, [effectiveJobId, effectiveAssignmentId])

  const draftFlow = useAssignmentQuestionDrafts({
    jobId: effectiveJobId,
    questions: review.questions,
    onDirtyChange,
    onSave,
    onSaveScores,
    onRefresh: onRefreshReview,
    // Edit mode keeps changes local until "Xong" (or switching question). The source-editing layout has no
    // "Xong" step, so it keeps saving each edit.
    autosave: sourceEditing || workspaceMode === 'preview',
  })
  const referenceScopeRef = useRef({ key: effectiveJobId })
  if (referenceScopeRef.current.key !== effectiveJobId)
    referenceScopeRef.current = { key: effectiveJobId }
  const prepareReferenceContext = async (
    questionId: string,
  ): Promise<TeacherReferenceContext> => {
    const scope = referenceScopeRef.current
    if (!onSaveReferenceDraft) {
      if (effectiveAssignmentId)
        return { assignmentId: effectiveAssignmentId, questionId }
      throw new Error('Không xác định được câu hỏi để xử lý lời giải.')
    }
    const saved = await draftFlow.saveAll()
    if (!saved.success)
      throw new Error('Chưa lưu được chỉnh sửa câu hỏi. Vui lòng thử lại.')
    if (referenceScopeRef.current !== scope)
      throw new Error('Đã chuyển sang đề khác.')
    const next = await onSaveReferenceDraft()
    if (referenceScopeRef.current !== scope)
      throw new Error('Đã chuyển sang đề khác.')
    const mapping = next.questions.find(
      (item) =>
        item.sourceQuestionId.toLowerCase() === questionId.toLowerCase(),
    )
    if (!mapping) throw new Error('Phản hồi lưu draft thiếu mapping câu hỏi.')
    return { assignmentId: next.assignmentId, questionId: mapping.questionId }
  }

  // Attached solution files live outside the question draft, so saving drafts alone never uploads them.
  // Persist them (no OCR/AI) whenever the teacher saves or leaves, otherwise they vanish on reload.
  const persistReferenceDrafts = async (): Promise<boolean> => {
    const pending = review.questions.filter(
      (question) =>
        question.type === 'ESSAY' &&
        hasLocalRubricReference(getRubricReferenceDraft(question.questionId)),
    )
    if (!pending.length) return true
    const scope = referenceScopeRef.current
    try {
      const referenceDraft = onSaveReferenceDraft
        ? await onSaveReferenceDraft()
        : undefined
      for (const question of pending) {
        if (referenceScopeRef.current !== scope) return true
        const mapping = referenceDraft?.questions.find(
          (item) =>
            item.sourceQuestionId.toLowerCase() ===
            question.questionId.toLowerCase(),
        )
        const context = referenceDraft
          ? mapping && {
              assignmentId: referenceDraft.assignmentId,
              questionId: mapping.questionId,
            }
          : review.job.assignmentId
            ? {
                assignmentId: review.job.assignmentId,
                questionId: question.questionId,
              }
            : undefined
        if (!context) continue
        const referenceInput = getRubricReferenceDraft(question.questionId) ?? ''
        const prepared = await persistRubricTeacherReference({
          context,
          answer: referenceInput,
          isActive: () => referenceScopeRef.current === scope,
        })
        if (prepared.attachmentContent !== undefined) {
          const text = joinEditorSegments(
            splitEditorSegments(referenceInput).filter(
              (segment) =>
                segment.kind === 'text' || segment.block.kind === 'table',
            ),
          )
          setRubricReferenceDraft(
            question.questionId,
            [text, prepared.attachmentContent].filter(Boolean).join('\n\n'),
          )
        }
      }
      return true
    } catch (error) {
      message.error(
        getApiErrorMessage(error, 'Chưa lưu được tệp đính kèm lời giải. Vui lòng thử lại.'),
      )
      return false
    }
  }

  const scoreBounds = assignmentScoreBounds(review.questions.length)
  const questionIds = useMemo(
    () => review.questions.map((question) => question.questionId),
    [review.questions],
  )
  const activeIndex = Math.max(0, questionIds.indexOf(activeId))
  const activeQuestion = draftFlow.drafts[activeIndex]
  const activeRecord = activeQuestion
    ? draftFlow.records[activeQuestion.questionId]
    : undefined
  const singleGeneratingRef = useRef(new Set<string>())
  const generationModes = useRef(new Map<string, WorkspaceMode>())
  const [singleGenerating, setSingleGenerating] = useState<Set<string>>(
    new Set(),
  )
  const updateSingleGenerating = (questionId: string, generating: boolean) => {
    if (singleGeneratingRef.current.has(questionId) === generating) return
    if (generating) {
      generationModes.current.set(questionId, workspaceMode)
      singleGeneratingRef.current.add(questionId)
    } else {
      generationModes.current.delete(questionId)
      singleGeneratingRef.current.delete(questionId)
    }
    setSingleGenerating(new Set(singleGeneratingRef.current))
  }

  /** "Xong": save this question and its barem together, and only leave edit mode once that worked. */
  const [finishingEdit, setFinishingEdit] = useState(false)
  const finishEditing = async () => {
    const questionId = activeQuestion?.questionId
    if (!questionId) {
      setWorkspaceMode('preview')
      return
    }
    setFinishingEdit(true)
    try {
      if (await draftFlow.flushQuestion(questionId)) setWorkspaceMode('preview')
      // The reason (invalid question, conflict, network) is shown on the question itself.
      else void message.error('Chưa lưu được câu hỏi. Vui lòng kiểm tra lại rồi bấm Xong.')
    } finally {
      setFinishingEdit(false)
    }
  }
  const isEssayLocked = (question: { type: string; questionId: string }) =>
    question.type === 'ESSAY' &&
    (batchSubmitting ||
      isBatchGenerating ||
      isBatchSynchronizing ||
      singleGeneratingRef.current.has(question.questionId))

  const essayDrafts = useMemo(
    () => draftFlow.drafts.filter((q) => q.type === 'ESSAY'),
    [draftFlow.drafts],
  )
  const essayCount = essayDrafts.length
  const missingRubricDrafts = essayDrafts.filter((q) => {
    const rubric = normalizeRubricPayload(q.rubric)
    return (
      !rubric.steps.length &&
      !rubric.methods?.some((method) => method.steps.length)
    )
  })
  const selectedBatchDrafts =
    batchMode === 'all' ? essayDrafts : missingRubricDrafts
  const completedRubricCount = essayCount - missingRubricDrafts.length
  const isAllRubricsCompleted =
    essayCount > 0 && completedRubricCount === essayCount

  useEffect(() => {
    setBatchProgress(
      getBatchRubricProgress(
        effectiveAssignmentId || effectiveJobId,
        review.questions,
      ),
    )
    reconcileBatchRubricSnapshot(
      effectiveAssignmentId || effectiveJobId,
      review.questions,
    )
  }, [effectiveAssignmentId, effectiveJobId, review.questions])

  // Realtime delivery has no replay guarantee. Recover durable data without
  // treating an HTTP refresh (or an old rubric) as completion of the AI run.
  useEffect(() => {
    if (!onRefreshReview) return
    let active = true
    let refreshing = false
    const refresh = () => {
      if (!active || refreshing || document.visibilityState === 'hidden') return
      refreshing = true
      void onRefreshReview()
        .then(() => {
          if (active && retryBatchRefreshRef.current === refresh) {
            setBatchSyncError(false)
            retryBatchRefreshRef.current = null
          }
        })
        .catch(() => {
          if (active) {
            setBatchSyncError(true)
            retryBatchRefreshRef.current = refresh
          }
        })
        .finally(() => {
          refreshing = false
        })
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    const unsubscribe = subscribeAppHubStarted(refresh)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', refresh)
    // Import review is the durable endpoint; there is no rubric batch status API.
    const timer = isBatchGenerating
      ? window.setInterval(refresh, 10_000)
      : undefined
    return () => {
      active = false
      unsubscribe()
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', refresh)
      window.clearInterval(timer)
      if (retryBatchRefreshRef.current === refresh)
        retryBatchRefreshRef.current = null
    }
  }, [
    isBatchGenerating,
    effectiveJobId,
    effectiveAssignmentId,
    onRefreshReview,
  ])

  useEffect(() => {
    const normalizeId = (id: unknown) =>
      String(id ?? '')
        .trim()
        .toLowerCase()
    if (!onRefreshReview) return
    let active = true
    setIsBatchSynchronizing(false)
    setBatchSyncError(false)
    const unsubscribe = subscribeRubricBatchCompleted((payload) => {
      const ids = [payload.jobId, payload.assignmentId]
        .map(normalizeId)
        .filter(Boolean)
      const matching = [effectiveJobId, effectiveAssignmentId]
        .map(normalizeId)
        .some((id) => ids.includes(id))
      const scopeId = effectiveAssignmentId || effectiveJobId
      if (!matching || !matchesBatchRubricJob(scopeId, payload.batchJobId)) {
        console.warn('[Rubric sync] Completion ignored', {
          reason: !matching ? 'scope_mismatch' : 'batch_mismatch',
          scopeId,
          eventJobId: payload.jobId,
          eventAssignmentId: payload.assignmentId,
          batchJobId: payload.batchJobId,
        })
        return
      }
      console.info(
        '[Rubric sync] Completion matched; refreshing backend review',
        { scopeId, batchJobId: payload.batchJobId },
      )
      const operation = getBatchRubricOperation(scopeId)
      const failed = String(payload.status ?? '').toUpperCase() === 'FAILED'
      if (failed) {
        failBatchRubricPending(scopeId, operation)
        message.error('Tạo Barem AI thất bại. Vui lòng thử lại.')
      }
      const refresh = () => {
        if (!active) return
        setIsBatchSynchronizing(true)
        setBatchSyncError(false)
        void onRefreshReview()
          .then(() => {
            if (!active) return
            if (!failed) clearBatchRubricPending(scopeId, operation)
            setIsBatchGenerating(isBatchRubricPending(scopeId))
            setBatchProgress(0)
            if (retryBatchRefreshRef.current === refresh)
              retryBatchRefreshRef.current = null
          })
          .catch((error) => {
            console.error('[Rubric sync] Review refresh failed', {
              scopeId,
              error,
            })
            if (active) setBatchSyncError(true)
          })
          .finally(() => {
            if (active) setIsBatchSynchronizing(false)
          })
      }
      retryBatchRefreshRef.current = refresh
      refresh()
    })
    return () => {
      active = false
      retryBatchRefreshRef.current = null
      unsubscribe()
    }
  }, [effectiveJobId, effectiveAssignmentId, onRefreshReview])

  const handleBatchGenerateRubrics = async () => {
    if (
      !selectedBatchDrafts.length ||
      isBatchGenerating ||
      isBatchSynchronizing ||
      singleGeneratingRef.current.size ||
      batchRequestRef.current
    )
      return
    batchRequestRef.current = true
    setBatchSubmitting(true)
    const referenceScope = referenceScopeRef.current
    let preparedBatchDrafts = selectedBatchDrafts
    try {
      const saved = await draftFlow.saveAll()
      if (!saved.success) {
        batchRequestRef.current = false
        return
      }
      const referenceDraft = onSaveReferenceDraft
        ? await onSaveReferenceDraft()
        : undefined
      preparedBatchDrafts = []
      for (const question of selectedBatchDrafts) {
        if (referenceScopeRef.current !== referenceScope)
          throw new Error('Đã chuyển sang đề khác.')
        const mapping = referenceDraft?.questions.find(
          (item) =>
            item.sourceQuestionId.toLowerCase() ===
            question.questionId.toLowerCase(),
        )
        if (referenceDraft && !mapping)
          throw new Error('Phản hồi lưu draft thiếu mapping câu hỏi.')
        const context =
          referenceDraft && mapping
            ? {
                assignmentId: referenceDraft.assignmentId,
                questionId: mapping.questionId,
              }
            : !onSaveReferenceDraft && review.job.assignmentId
              ? {
                  assignmentId: review.job.assignmentId,
                  questionId: question.questionId,
                }
              : undefined
        if (!context) {
          preparedBatchDrafts.push(question)
          continue
        }
        const referenceInput = getRubricReferenceDraft(question.questionId)
        const answer =
          question.rubric?.finalAnswer || question.explanation || ''
        const prepared = await prepareRubricTeacherReference({
          context,
          answer: [answer, referenceInput].filter(Boolean).join('\n\n'),
          retainExistingAttachments: referenceInput === undefined,
          isActive: () => referenceScopeRef.current === referenceScope,
        })
        if (prepared.attachmentContent !== undefined) {
          const text = joinEditorSegments(
            splitEditorSegments(referenceInput ?? '').filter(
              (segment) =>
                segment.kind === 'text' || segment.block.kind === 'table',
            ),
          )
          setRubricReferenceDraft(
            question.questionId,
            [text, prepared.attachmentContent].filter(Boolean).join('\n\n'),
          )
        }
        const next = { ...question }
        preparedBatchDrafts.push(next)
      }
      if (referenceScopeRef.current !== referenceScope)
        throw new Error('Đã chuyển sang đề khác.')
      if (!(await draftFlow.saveAll()).success)
        throw new Error('Chưa lưu được lời giải trước khi tạo Barem.')
    } catch (error) {
      batchRequestRef.current = false
      message.error(
        getApiErrorMessage(error, 'Chưa xử lý được lời giải để tạo Barem.'),
      )
      return
    } finally {
      setBatchSubmitting(false)
    }
    setBatchModalOpen(false)
    setBatchTargetCount(selectedBatchDrafts.length)
    setIsBatchGenerating(true)
    setBatchProgress(0)

    const rawJobId = jobId || review.job?.jobId || review.job.jobId || ''
    const rawAssignmentId = onSaveReferenceDraft
      ? ''
      : review.job.assignmentId || ''

    const effectiveJobId = rawAssignmentId ? null : rawJobId || null
    const effectiveAssignmentId = rawAssignmentId ? rawAssignmentId : null
    const questionIds = selectedBatchDrafts.map((q) => q.questionId)
    draftFlow.markRubricGenerationQueued(questionIds)

    const rubricBaseline = Object.fromEntries(
      preparedBatchDrafts.map((q) => [
        q.questionId.trim().toLowerCase(),
        JSON.stringify(q.rubric ?? null),
      ]),
    )
    if (effectiveJobId) markBatchRubricPending(effectiveJobId, rubricBaseline)
    if (effectiveAssignmentId)
      markBatchRubricPending(effectiveAssignmentId, rubricBaseline)

    const scopeId = effectiveAssignmentId || effectiveJobId || ''
    const operation = getBatchRubricOperation(scopeId)
    try {
      const res = await generateBatch.mutateAsync({
        jobId: effectiveJobId,
        assignmentId: effectiveAssignmentId,
        questionIds,
      })
      if (getBatchRubricOperation(scopeId) !== operation) return
      const batchJobId = res.batchJobId
      if (batchJobId) {
        if (effectiveJobId) setBatchRubricJobId(effectiveJobId, batchJobId)
        if (effectiveAssignmentId)
          setBatchRubricJobId(effectiveAssignmentId, batchJobId)
      }
      if (batchJobId || res) {
        const msg =
          res.message ||
          `Đang tạo Barem AI cho ${selectedBatchDrafts.length} câu tự luận...`
        message.info(msg)
        return
      }
    } catch (error) {
      if (getBatchRubricOperation(scopeId) !== operation) return
      failBatchRubricPending(scopeId, operation)
      setIsBatchGenerating(false)
      batchRequestRef.current = false
      setBatchProgress(0)
      message.error(
        getApiErrorMessage(
          error,
          'Không thể gửi yêu cầu tạo Barem. Vui lòng tải lại hoặc thử lại.',
        ),
      )
    }
  }

  return {
    persistReferenceDrafts,
    fullscreen,
    activeId,
    setActiveId,
    sourceCollapsed,
    setSourceCollapsed,
    workspaceMode,
    setWorkspaceMode,
    finishEditing,
    finishingEdit,
    effectiveJobId,
    effectiveAssignmentId,
    isBatchGenerating,
    batchProgress,
    batchModalOpen,
    setBatchModalOpen,
    batchMode,
    setBatchMode,
    batchSubmitting,
    batchTargetCount,
    isBatchSynchronizing,
    batchSyncError,
    retryBatchRefreshRef,
    draftFlow,
    prepareReferenceContext,
    scoreBounds,
    questionIds,
    activeIndex,
    activeQuestion,
    activeRecord,
    generationModes,
    singleGenerating,
    updateSingleGenerating,
    isEssayLocked,
    essayCount,
    missingRubricDrafts,
    selectedBatchDrafts,
    completedRubricCount,
    isAllRubricsCompleted,
    handleBatchGenerateRubrics,
  }
}
