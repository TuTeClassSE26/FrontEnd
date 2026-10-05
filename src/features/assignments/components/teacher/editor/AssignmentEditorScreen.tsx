import { CheckOutlined, EditOutlined, ExclamationCircleFilled, FileTextOutlined, LeftOutlined, RightOutlined, StarOutlined } from '@ant-design/icons'
import { Alert, Button, ConfigProvider, Modal, Radio, Spin, Splitter, message } from 'antd'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { generateRubricsBatchApi } from '@/features/grading'
import { reconcileBatchRubricSnapshot, getBatchRubricOperation, matchesBatchRubricJob, setBatchRubricJobId, failBatchRubricPending, clearBatchRubricPending, isBatchRubricPending, markBatchRubricPending, subscribeBatchRubricStore } from '../../../utils/batchRubricStore'
import { subscribeAppHubStarted, subscribeRubricBatchCompleted } from '@/services/realtime/appHubConnection'
import { getBatchRubricProgress } from '../../../utils/batchRubricStore'
import { useActiveQuestionByScroll } from '../../../hooks/teacher/useActiveQuestionByScroll'
import { useAssignmentFullscreen } from '../../../hooks/teacher/useAssignmentFullscreen'
import { useAssignmentQuestionDrafts } from '../../../hooks/teacher/useAssignmentQuestionDrafts'
import { useWorkspaceQuestionScrollNav } from '../../../hooks/teacher/useWorkspaceQuestionScrollNav'
import { assignmentScoreBounds, ASSIGNMENT_MAX_SCORED_QUESTIONS } from '../../../utils/assignmentScoreDistribution'
import type { AssignmentQuestion, UpdateAssignmentQuestionInput } from '../../../types/assignmentQuestion.types'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { AssignmentSourceDocument } from './AssignmentSourceDocument'
import { EditorSaveIndicator } from './EditorSaveIndicator'
import { OriginalExamPreview } from './OriginalExamPreview'
import { QuestionEditor } from './QuestionEditor'
import { AssignmentEditorMediaProvider } from './assignmentEditorMedia'
import { ReviewQuestionPicker, ReviewQuestionStatus } from './ReviewQuestionPicker'
import { StudentQuestionPreview } from './StudentQuestionPreview'
import { restoreImportedContent } from './mathliveContent'
import './assignment-source-editor.css'

export type SaveAllAssignmentDrafts = () => Promise<boolean>
type WorkspaceMode = 'preview' | 'edit'

function EssayBatchGuard({ locked, children }: { locked: boolean; children: ReactNode }) {
  return (
    <Spin spinning={locked} tip="AI đang tạo và đồng bộ Barem...">
      <div inert={locked || undefined} aria-busy={locked}>{children}</div>
    </Spin>
  )
}

interface AssignmentEditorScreenProps {
  jobId?: string
  sourceEditing?: boolean
  review: AssignmentReview
  onRefreshReview?: () => Promise<unknown>
  onDirtyChange: (dirty: boolean) => void
  onSave: (questionId: string, input: UpdateAssignmentQuestionInput) => Promise<AssignmentQuestion>
  onSaveScores?: (questions: Array<{ questionId: string; score: number }>) => Promise<unknown>
  onRegisterSaveAll: (handler: SaveAllAssignmentDrafts | null) => void
}

export function AssignmentEditorScreen({ jobId, review, onDirtyChange, onRefreshReview, onSave, onSaveScores = async () => undefined, onRegisterSaveAll, sourceEditing = false }: AssignmentEditorScreenProps) {
  const fullscreen = useAssignmentFullscreen()
  const firstId = review.questions[0]?.questionId ?? ''
  const [activeId, setActiveId] = useState(firstId)
  const [sourceCollapsed, setSourceCollapsed] = useState(false)
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('preview')

  const effectiveJobId = jobId || review.job?.jobId || (review.job as any)?.assignmentId || 'draft'
  const effectiveAssignmentId = (review.job as any)?.assignmentId || ''

  const [isBatchGenerating, setIsBatchGenerating] = useState(() => isBatchRubricPending(effectiveJobId) || isBatchRubricPending(effectiveAssignmentId))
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
      const pending = isBatchRubricPending(effectiveJobId) || isBatchRubricPending(effectiveAssignmentId)
      batchRequestRef.current = pending
      setIsBatchGenerating(pending)
    }
    checkState()
    return subscribeBatchRubricStore(checkState)
  }, [effectiveJobId, effectiveAssignmentId])

  const draftFlow = useAssignmentQuestionDrafts({ jobId: effectiveJobId, questions: review.questions, onDirtyChange, onSave, onSaveScores })
  const scoreBounds = assignmentScoreBounds(review.questions.length)
  const questionIds = useMemo(() => review.questions.map((question) => question.questionId), [review.questions])
  const activeIndex = Math.max(0, questionIds.indexOf(activeId))
  const activeQuestion = draftFlow.drafts[activeIndex]
  const activeRecord = activeQuestion ? draftFlow.records[activeQuestion.questionId] : undefined
  const singleGeneratingRef = useRef(new Set<string>())
  const [singleGenerating, setSingleGenerating] = useState<Set<string>>(new Set())
  const updateSingleGenerating = (questionId: string, generating: boolean) => {
    if (singleGeneratingRef.current.has(questionId) === generating) return
    if (generating) singleGeneratingRef.current.add(questionId)
    else singleGeneratingRef.current.delete(questionId)
    setSingleGenerating(new Set(singleGeneratingRef.current))
  }
  const isEssayLocked = (question: { type: string; questionId: string }) => question.type === 'ESSAY' && (isBatchGenerating || isBatchSynchronizing || singleGeneratingRef.current.has(question.questionId))

  const essayDrafts = useMemo(() => draftFlow.drafts.filter((q) => q.type === 'ESSAY'), [draftFlow.drafts])
  const essayCount = essayDrafts.length
  const missingRubricDrafts = essayDrafts.filter(q => !q.rubric?.steps?.length && !q.rubric?.methods?.some(method => method.steps?.length))
  const selectedBatchDrafts = batchMode === 'all' ? essayDrafts : missingRubricDrafts
  const completedRubricCount = essayCount - missingRubricDrafts.length
  const isAllRubricsCompleted = essayCount > 0 && completedRubricCount === essayCount

  useEffect(() => {
    setBatchProgress(getBatchRubricProgress(effectiveAssignmentId || effectiveJobId, review.questions))
    reconcileBatchRubricSnapshot(effectiveAssignmentId || effectiveJobId, review.questions)
  }, [effectiveAssignmentId, effectiveJobId, review.questions])

  useEffect(() => {
    console.table(review.questions.map(question => {
      const draft = draftFlow.drafts.find(item => item.questionId === question.questionId)
      const record = draftFlow.records[question.questionId]
      return {
        source: 'editor render', questionId: question.questionId,
        backendSteps: question.rubric?.steps?.length ?? 0,
        backendMethods: question.rubric?.methods?.length ?? 0,
        draftSteps: draft?.rubric?.steps?.length ?? 0,
        draftMethods: draft?.rubric?.methods?.length ?? 0,
        dirty: record?.dirty ?? false, saving: record?.saving ?? false,
        conflict: Boolean(draftFlow.backendConflicts[question.questionId]),
      }
    }))
  }, [review.questions, draftFlow.drafts, draftFlow.records, draftFlow.backendConflicts])

  // Realtime delivery has no replay guarantee. Recover durable data without
  // treating an HTTP refresh (or an old rubric) as completion of the AI run.
  useEffect(() => {
    if (!onRefreshReview) return
    let active = true
    let refreshing = false
    const refresh = () => {
      if (!active || refreshing || document.visibilityState === 'hidden') return
      refreshing = true
      void onRefreshReview().then(() => {
        if (active && retryBatchRefreshRef.current === refresh) {
          setBatchSyncError(false)
          retryBatchRefreshRef.current = null
        }
      }).catch(() => {
        if (active) {
          setBatchSyncError(true)
          retryBatchRefreshRef.current = refresh
        }
      }).finally(() => { refreshing = false })
    }
    const onVisible = () => { if (document.visibilityState === 'visible') refresh() }
    const unsubscribe = subscribeAppHubStarted(refresh)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', refresh)
    // Import review is the durable endpoint; there is no rubric batch status API.
    const timer = isBatchGenerating ? window.setInterval(refresh, 10_000) : undefined
    return () => {
      active = false
      unsubscribe()
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', refresh)
      window.clearInterval(timer)
      if (retryBatchRefreshRef.current === refresh) retryBatchRefreshRef.current = null
    }
  }, [isBatchGenerating, effectiveJobId, effectiveAssignmentId, onRefreshReview])

  useEffect(() => {
    const normalizeId = (id: unknown) => String(id ?? '').trim().toLowerCase()
    if (!onRefreshReview) return
    let active = true
    setIsBatchSynchronizing(false)
    setBatchSyncError(false)
    const unsubscribe = subscribeRubricBatchCompleted((payload) => {
      const ids = [payload.jobId, (payload as any).job_id, payload.assignmentId, (payload as any).assignment_id]
        .map(normalizeId).filter(Boolean)
      const matching = [effectiveJobId, effectiveAssignmentId].map(normalizeId).some(id => ids.includes(id))
      const scopeId = effectiveAssignmentId || effectiveJobId
      if (!matching || !matchesBatchRubricJob(scopeId, payload.batchJobId)) {
        console.warn('[Rubric sync] Completion ignored', {
          reason: !matching ? 'scope_mismatch' : 'batch_mismatch',
          scopeId, eventJobId: payload.jobId, eventAssignmentId: payload.assignmentId, batchJobId: payload.batchJobId,
        })
        return
      }
      console.info('[Rubric sync] Completion matched; refreshing backend review', { scopeId, batchJobId: payload.batchJobId })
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
        void onRefreshReview().then(() => {
          if (!active) return
          if (!failed) clearBatchRubricPending(scopeId, operation)
          setIsBatchGenerating(isBatchRubricPending(scopeId))
          setBatchProgress(0)
          if (retryBatchRefreshRef.current === refresh) retryBatchRefreshRef.current = null
        }).catch((error) => {
          console.error('[Rubric sync] Review refresh failed', { scopeId, error })
          if (active) setBatchSyncError(true)
        }).finally(() => {
          if (active) setIsBatchSynchronizing(false)
        })
      }
      retryBatchRefreshRef.current = refresh
      refresh()
    })
    return () => { active = false; retryBatchRefreshRef.current = null; unsubscribe() }
  }, [effectiveJobId, effectiveAssignmentId, onRefreshReview])

  const handleBatchGenerateRubrics = async () => {
    if (!selectedBatchDrafts.length || isBatchGenerating || isBatchSynchronizing || singleGeneratingRef.current.size || batchRequestRef.current) return
    batchRequestRef.current = true
    setBatchSubmitting(true)
    let saved: Awaited<ReturnType<typeof draftFlow.saveAll>>
    try { saved = await draftFlow.saveAll() }
    finally { setBatchSubmitting(false) }
    if (!saved.success) { batchRequestRef.current = false; return }
    setBatchModalOpen(false)
    setBatchTargetCount(selectedBatchDrafts.length)
    setIsBatchGenerating(true)
    setBatchProgress(0)

    const rawJobId = jobId || review.job?.jobId || (review.job as any)?.jobId || ''
    const rawAssignmentId = (review.job as any)?.assignmentId || ''

    const effectiveJobId = rawAssignmentId ? null : (rawJobId || null)
    const effectiveAssignmentId = rawAssignmentId ? rawAssignmentId : null
    const questionIds = selectedBatchDrafts.map((q) => q.questionId)
    draftFlow.markRubricGenerationQueued(questionIds)

    const rubricBaseline = Object.fromEntries(selectedBatchDrafts.map(q => [q.questionId.trim().toLowerCase(), JSON.stringify(q.rubric ?? null)]))
    if (effectiveJobId) markBatchRubricPending(effectiveJobId, rubricBaseline)
    if (effectiveAssignmentId) markBatchRubricPending(effectiveAssignmentId, rubricBaseline)

    const scopeId = effectiveAssignmentId || effectiveJobId || ''
    const operation = getBatchRubricOperation(scopeId)
    try {
      const res = await generateRubricsBatchApi({
        jobId: effectiveJobId,
        assignmentId: effectiveAssignmentId,
        questionIds,
      })
      if (getBatchRubricOperation(scopeId) !== operation) return
      const batchJobId =
        (res as any)?.batchJobId ||
        (res as any)?.BatchJobId ||
        (res as any)?.data?.batchJobId ||
        (res as any)?.data?.BatchJobId ||
        (res as any)?.id
      if (batchJobId) {
        if (effectiveJobId) setBatchRubricJobId(effectiveJobId, batchJobId)
        if (effectiveAssignmentId) setBatchRubricJobId(effectiveAssignmentId, batchJobId)
      }
      if (batchJobId || res) {
        const msg = (res as any)?.message || (res as any)?.Message || `Đang tạo Barem AI cho ${selectedBatchDrafts.length} câu tự luận...`
        message.info(msg)
        return
      }
    } catch {
      if (getBatchRubricOperation(scopeId) !== operation) return
      failBatchRubricPending(scopeId, operation)
      setIsBatchGenerating(false)
      batchRequestRef.current = false
      setBatchProgress(0)
      message.error('Không thể gửi yêu cầu tạo Barem. Vui lòng tải lại hoặc thử lại.')
    }
  }
  const records = Object.values(draftFlow.records)
  const reconciliationAlert = <>
    <ConfigProvider theme={{ token: { colorPrimary: '#0f766e', colorInfo: '#0f766e' } }}>
    <Modal open={batchModalOpen} centered width={480}
      title={<div style={{ textAlign: 'center', color: '#115e59' }}><FileTextOutlined style={{ marginRight: 8 }} />Tạo Barem AI cho đề</div>}
      onCancel={() => setBatchModalOpen(false)} closable={!batchSubmitting} maskClosable={!batchSubmitting}
      footer={<div style={{ display: 'flex', justifyContent: 'center' }}>
        <Button type="primary" icon={<FileTextOutlined />} loading={batchSubmitting}
          disabled={!selectedBatchDrafts.length || isBatchGenerating || isBatchSynchronizing}
          onClick={() => void handleBatchGenerateRubrics()}
          style={{ padding: '0 24px' }}>Bắt đầu</Button>
      </div>}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', margin: '20px 0', padding: 16, borderRadius: 10, background: '#f0fdfa', border: '1px solid #99f6e4', textAlign: 'center', color: '#475569' }}>
        <div><div>Câu tự luận</div><strong style={{ color: '#334155', fontSize: 20 }}>{essayCount} câu</strong></div>
        <div style={{ borderLeft: '1px solid #99f6e4' }}><div>Sẽ tạo Barem</div><strong style={{ color: '#0f766e', fontSize: 20 }}>{selectedBatchDrafts.length} câu</strong></div>
      </div>
      <Radio.Group value={batchMode} disabled={batchSubmitting} onChange={event => setBatchMode(event.target.value)} style={{ display: 'grid', gap: 16 }}>
        <Radio value="missing" style={{ margin: 0, padding: 12, borderRadius: 10, border: `1px solid ${batchMode === 'missing' ? '#5eead4' : '#e2e8f0'}`, background: batchMode === 'missing' ? '#f0fdfa' : '#ffffff' }}><strong>Câu chưa có Barem ({missingRubricDrafts.length})</strong>
        </Radio>
        <Radio value="all" style={{ margin: 0, padding: 12, borderRadius: 10, border: `1px solid ${batchMode === 'all' ? '#5eead4' : '#e2e8f0'}`, background: batchMode === 'all' ? '#f0fdfa' : '#ffffff' }}><strong>Tạo lại tất cả ({essayCount})</strong>
        </Radio>
      </Radio.Group>
      <p style={{ color: '#6b7280', fontSize: 13, marginTop: 16 }}>Câu tự luận tạm khóa khi AI xử lý.</p>
      {!selectedBatchDrafts.length && <Alert type="info" showIcon icon={<ExclamationCircleFilled style={{ color: '#eab308' }} />} style={{ background: 'transparent', border: 'none', padding: 0, color: '#475569' }} message="Tất cả câu tự luận đã có Barem. Tạo lại tất cả nếu cần." />}
    </Modal>
    </ConfigProvider>
    {batchSyncError && <Alert type="error" showIcon title="Không thể tải Barem mới. Nội dung hiện có được giữ lại." action={<Button disabled={isBatchSynchronizing} onClick={() => retryBatchRefreshRef.current?.()}>Thử tải lại</Button>} />}
    {Object.keys(draftFlow.backendConflicts).length > 0 && (
    <Alert type="warning" showIcon title="Có Barem mới từ máy chủ. Các chỉnh sửa sau khi gửi yêu cầu AI được giữ lại."
      action={<Button disabled={Boolean(activeRecord?.saving)} onClick={() => { if (activeQuestion) draftFlow.acceptBackendRubric(activeQuestion.questionId) }}>Dùng Barem máy chủ cho câu hiện tại</Button>} />
    )}
  </>
  const saveState = {
    saving: records.some((record) => record.saving),
    dirty: records.some((record) => record.dirty),
    error: activeRecord?.error ?? records.find((record) => record.error)?.error ?? null,
  }
  const { containerRef, registerQuestion, activateQuestion } = useActiveQuestionByScroll({
    questionIds,
    activeId: activeQuestion?.questionId ?? '',
    onActiveChange: setActiveId,
  })

  useEffect(() => {
    if (!questionIds.length) setActiveId('')
    else if (!questionIds.includes(activeId)) setActiveId(questionIds[0])
  }, [activeId, questionIds])

  useEffect(() => {
    for (const draft of draftFlow.drafts) {
      const original = review.questions.find((question) => question.questionId === draft.questionId)?.content
      const restored = restoreImportedContent(draft.content, original)
      if (restored !== draft.content) draftFlow.updateDraft(draft.questionId, { ...draft, content: restored })
    }
  }, [draftFlow, review.questions])

  const saveAllForTransition = useCallback(async () => {
    const result = await draftFlow.saveAll()
    if (result.success) return true
    const firstFailed = result.failedIds[0]
    if (firstFailed) {
      if (sourceEditing) activateQuestion(firstFailed, true)
      else {
        setActiveId(firstFailed)
        setWorkspaceMode('edit')
      }
    }
    void message.error(`Không thể lưu ${result.failedIds.length} câu hỏi. Vui lòng kiểm tra lại.`)
    return false
  }, [activateQuestion, draftFlow, sourceEditing])

  useEffect(() => {
    onRegisterSaveAll(saveAllForTransition)
    return () => onRegisterSaveAll(null)
  }, [onRegisterSaveAll, saveAllForTransition])

  const selectQuestion = (questionId: string) => {
    if (activeId && activeId !== questionId) void draftFlow.flushQuestion(activeId)
    setActiveId(questionId)
  }

  const moveTo = useCallback((index: number) => {
    const question = draftFlow.drafts[index]
    if (!question) return
    if (sourceEditing) activateQuestion(question.questionId, true)
    else {
      if (activeId && activeId !== question.questionId) void draftFlow.flushQuestion(activeId)
      setActiveId(question.questionId)
    }
  }, [activateQuestion, activeId, draftFlow, sourceEditing])

  const workspaceScrollRef = useRef<HTMLDivElement>(null)
  useWorkspaceQuestionScrollNav({
    scrollRef: workspaceScrollRef,
    activeIndex,
    questionCount: draftFlow.drafts.length,
    onNavigate: moveTo,
    enabled: !sourceEditing,
    bindKey: `${workspaceMode}:${activeId}`,
  })

  if (!draftFlow.drafts.length) return <div className="teacher-exam-import__review-layout"><Alert type="info" message="Không có câu hỏi để chỉnh sửa." /></div>

  const hasOriginalPreview = Boolean(review.previewPdfUrl)

  if (sourceEditing) {
    const content = (
      <div className={`teacher-exam-import__review-layout${hasOriginalPreview ? (sourceCollapsed ? ' is-preview-collapsed' : '') : ' is-ai-source'}`}>
        {hasOriginalPreview ? (
          <AssignmentSourceDocument url={review.previewPdfUrl} collapsed={sourceCollapsed} onToggle={() => setSourceCollapsed((current) => !current)} />
        ) : null}
        <section className="teacher-exam-import__review-workspace" aria-label="Danh sách câu hỏi chỉnh sửa">
          <nav className="assignment-source-editor__navigator" aria-label="Điều hướng câu hỏi">
            {draftFlow.drafts.map((question, index) => (
              <button type="button" key={question.questionId} aria-current={question.questionId === activeId} onClick={() => moveTo(index)}>{index + 1}</button>
            ))}
          </nav>
          {reconciliationAlert}
          {!scoreBounds && <Alert type="error" showIcon message={`Không thể phân bổ tổng 10 điểm cho ${review.questions.length} câu hỏi.`} description={`Mỗi câu cần ít nhất 0,10 điểm; đề chỉ hỗ trợ tối đa ${ASSIGNMENT_MAX_SCORED_QUESTIONS} câu.`} />}
          <div ref={containerRef} className="teacher-exam-import__question-editor-list">
            {draftFlow.drafts.map((question) => {
              const record = draftFlow.records[question.questionId]
              const active = question.questionId === activeQuestion?.questionId
              return (
                <article
                  key={question.questionId}
                  ref={registerQuestion(question.questionId)}
                  data-question-id={question.questionId}
                  className={`teacher-exam-import__question-card${active ? ' is-active' : ''}`}
                  onFocusCapture={() => activateQuestion(question.questionId)}
                  onPointerDown={() => activateQuestion(question.questionId)}
                >
                  <EssayBatchGuard locked={isEssayLocked(question)}><QuestionEditor
                    onRubricGeneratingChange={generating => updateSingleGenerating(question.questionId, generating)}
                    showSaveIndicator
                    jobId={review.job.jobId}
                    question={question}
                    dirty={record?.dirty ?? false}
                    isSaving={record?.saving ?? false}
                    errorMessage={record?.error ?? null}
                    onChange={(draft) => { if (!isEssayLocked(question)) draftFlow.updateDraft(question.questionId, draft) }}
                    onScoreChange={(score) => { if (!isEssayLocked(question)) draftFlow.updateScore(question.questionId, score) }}
                    scoreMin={scoreBounds?.min}
                    scoreMax={scoreBounds?.max}
                    scoreDisabled={!scoreBounds}
                  /></EssayBatchGuard>
                </article>
              )
            })}
          </div>
        </section>
      </div>
    )
    return (
      <AssignmentEditorMediaProvider jobId={review.job.jobId} figureUrls={review.figureUrls ?? {}}>
      <div ref={fullscreen.ref} className={`assignment-source-editor${fullscreen.expanded ? ' is-expanded' : ''}`}>
        <header>
          <strong>{hasOriginalPreview ? 'Chỉnh sửa đề · Đối chiếu đề gốc' : 'Chỉnh sửa đề tạo bằng AI'}</strong>
          <button type="button" onClick={() => void fullscreen.toggle()}>{fullscreen.isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}</button>
        </header>
        {content}
      </div>
      </AssignmentEditorMediaProvider>
    )
  }

  const sourcePane = hasOriginalPreview ? (
    <OriginalExamPreview
      fileName={review.originalFileName}
      previewUrl={review.previewPdfUrl}
      pageNumber={activeQuestion?.pageNumber}
      collapsed={sourceCollapsed}
      onToggleCollapsed={() => setSourceCollapsed((current) => !current)}
    />
  ) : null

  const workspacePane = (
    <section className="teacher-exam-import__review-workspace" aria-label="Xem trước và chỉnh sửa câu hỏi">
      {reconciliationAlert}
      <header className="teacher-exam-import__workspace-head">
        <div className="teacher-exam-import__workspace-status-slot">
          {activeQuestion ? <ReviewQuestionStatus question={activeQuestion} /> : null}
          {essayCount > 0 ? (
            <Button
              type="dashed"
              size="small"
              icon={
                isAllRubricsCompleted ? (
                  <CheckOutlined style={{ color: '#059669' }} />
                ) : (
                  <StarOutlined style={{ color: '#6366f1' }} />
                )
              }
              loading={isBatchGenerating || isBatchSynchronizing}
              disabled={singleGenerating.size > 0}
              onClick={() => { setBatchMode(missingRubricDrafts.length ? 'missing' : 'all'); setBatchModalOpen(true) }}
              className={`teacher-exam-import__batch-rubric-btn${isBatchGenerating ? ' is-generating' : ''}${isAllRubricsCompleted ? ' is-completed' : ''}`}
              title={
                isAllRubricsCompleted
                  ? `Đã tạo Barem AI cho tất cả ${essayCount} câu tự luận. Click để tạo lại hàng loạt.`
                  : `Tạo tự động Barem AI cho tất cả ${essayCount} câu tự luận trong đề`
              }
            >
              {isBatchSynchronizing
                ? 'Đang đồng bộ Barem...'
                : isBatchGenerating
                ? `Đang tạo (${batchProgress}/${batchTargetCount || essayCount})`
                : isAllRubricsCompleted
                ? `Đã tạo Barem (${essayCount}/${essayCount})`
                : completedRubricCount > 0
                ? `Đã tạo ${completedRubricCount}/${essayCount} Barem`
                : `Tạo Barem AI (${essayCount})`}
            </Button>
          ) : null}
        </div>
        <div className="teacher-exam-import__workspace-nav">
          <Button
            aria-label="Câu trước"
            disabled={activeIndex <= 0}
            icon={<LeftOutlined />}
            onClick={() => moveTo(activeIndex - 1)}
          />
          <ReviewQuestionPicker
            questions={draftFlow.drafts}
            activeId={activeId}
            onSelect={selectQuestion}
          />
          <Button
            aria-label="Câu tiếp theo"
            disabled={activeIndex === draftFlow.drafts.length - 1}
            icon={<RightOutlined />}
            onClick={() => moveTo(activeIndex + 1)}
          />
        </div>
        <div className="teacher-exam-import__workspace-actions">
          <EditorSaveIndicator dirty={saveState.dirty} saving={saveState.saving} error={saveState.error} />
          {workspaceMode === 'preview'
            ? <Button type="primary" icon={<EditOutlined aria-hidden />} onClick={() => setWorkspaceMode('edit')}>Sửa</Button>
            : <Button icon={<CheckOutlined aria-hidden />} onClick={() => setWorkspaceMode('preview')}>Xong</Button>}
        </div>
      </header>
      {!scoreBounds && <Alert type="error" showIcon message={`Không thể phân bổ tổng 10 điểm cho ${review.questions.length} câu hỏi.`} description={`Mỗi câu cần ít nhất 0,10 điểm; đề chỉ hỗ trợ tối đa ${ASSIGNMENT_MAX_SCORED_QUESTIONS} câu.`} />}
      <div ref={workspaceScrollRef} className="teacher-exam-import__workspace-body">
        {workspaceMode === 'preview' || !activeQuestion ? (
          <EssayBatchGuard locked={Boolean(activeQuestion && isEssayLocked(activeQuestion))}>
            <StudentQuestionPreview
              onRubricGeneratingChange={generating => { if (activeQuestion) updateSingleGenerating(activeQuestion.questionId, generating) }}
              jobId={effectiveJobId}
              question={activeQuestion}
              onStartEdit={() => setWorkspaceMode('edit')}
              onChange={activeQuestion ? (draft) => { if (!isEssayLocked(activeQuestion)) draftFlow.updateDraft(activeQuestion.questionId, draft) } : undefined}
            />
          </EssayBatchGuard>
        ) : (
          <article className="teacher-exam-import__question-card is-active" data-question-id={activeQuestion.questionId}>
            <EssayBatchGuard locked={isEssayLocked(activeQuestion)}>
              <QuestionEditor
                onRubricGeneratingChange={generating => updateSingleGenerating(activeQuestion.questionId, generating)}
                showAiAssist
                jobId={effectiveJobId}
                question={activeQuestion}
                errorMessage={activeRecord?.error ?? null}
                onChange={(draft) => { if (!isEssayLocked(activeQuestion)) draftFlow.updateDraft(activeQuestion.questionId, draft) }}
                onScoreChange={(score) => { if (!isEssayLocked(activeQuestion)) draftFlow.updateScore(activeQuestion.questionId, score) }}
                scoreMin={scoreBounds?.min}
                scoreMax={scoreBounds?.max}
                scoreDisabled={!scoreBounds}
              />
            </EssayBatchGuard>
          </article>
        )}
      </div>
    </section>
  )

  const wrapPanes = (content: ReactNode, layoutClass = '') => (
    <AssignmentEditorMediaProvider jobId={review.job.jobId} figureUrls={review.figureUrls ?? {}}>
      <div className={`teacher-exam-import__review-layout${layoutClass}`}>
        {content}
      </div>
    </AssignmentEditorMediaProvider>
  )

  // AI jobs have no original PDF — full-width workspace only (do not use is-source-collapsed:
  // that class reserves a 48px rail for a collapsed preview pane).
  if (!hasOriginalPreview) return wrapPanes(workspacePane, ' is-ai-source')

  if (sourceCollapsed) return wrapPanes(<>{sourcePane}{workspacePane}</>, ' is-source-collapsed')

  return wrapPanes(
    <Splitter className="teacher-exam-import__splitter">
      <Splitter.Panel defaultSize="42%" min="280" max="72%">
        {sourcePane}
      </Splitter.Panel>
      <Splitter.Panel min="360">
        {workspacePane}
      </Splitter.Panel>
    </Splitter>,
  )
}
